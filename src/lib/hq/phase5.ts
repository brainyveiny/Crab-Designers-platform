import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import type { Ticket } from "./phase1";
import { isOpenTicket } from "./phase1";

/**
 * Phase 5 — ChatGPT strict review P0/P1 (local/synthetic only).
 * P0: persistence, individual staff + MFA + RBAC, isolation, backups.
 * P1: ownership, incidents, releases/rollback, audit split, stale data.
 * Trim: hash-chain only critical events; channels are NOT source of truth.
 */

// ---------- Staff accounts, password, TOTP MFA, RBAC ----------
export type StaffRole = "founder" | "admin" | "manager" | "member" | "viewer";
export interface StaffAccount {
  id: string; name: string; email: string; role: StaffRole;
  projectIds: string[]; // isolation scope (founder/admin = all)
  passwordHash: string; // scrypt salt:hash, never plaintext
  totpSecret: string; mfaEnabled: boolean;
  status: "active" | "suspended" | "left"; createdAt: string; lastLoginAt: string | null;
}
export function hashPassword(pw: string, salt = randomBytes(16).toString("hex")): string {
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
}
export function verifyPassword(pw: string, stored: string): boolean {
  const [salt, hash] = stored.split(":"); if (!salt || !hash) return false;
  const a = Buffer.from(scryptSync(pw, salt, 64).toString("hex")); const b = Buffer.from(hash);
  return a.length === b.length && timingSafeEqual(a, b);
}
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32Decode(s: string): Buffer {
  let bits = 0, val = 0; const out: number[] = [];
  for (const ch of s.replace(/[\s=-]/g, "").toUpperCase()) {
    const i = B32.indexOf(ch); if (i < 0) continue;
    val = (val << 5) | i; bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}
export function totpCode(secret: string, at = new Date(), stepSec = 30): string {
  const counter = Math.floor(at.getTime() / 1000 / stepSec);
  const buf = Buffer.alloc(8); buf.writeBigUInt64BE(BigInt(counter));
  const mac = createHmac("sha1", base32Decode(secret)).update(buf).digest();
  const o = mac[mac.length - 1] & 15;
  const code = ((mac[o] & 127) << 24) | ((mac[o + 1] & 255) << 16) | ((mac[o + 2] & 255) << 8) | (mac[o + 3] & 255);
  return String(code % 1_000_000).padStart(6, "0");
}
export function verifyTotp(secret: string, code: string, at = new Date()): boolean {
  if (!/^\d{6}$/.test(code.trim())) return false;
  return [-30, 0, 30].some((d) => totpCode(secret, new Date(at.getTime() + d * 1000)) === code.trim());
}
export type Permission =
  | "staff.manage" | "invite.create" | "project.view" | "ticket.update" | "incident.manage"
  | "release.approve" | "release.deploy" | "backup.restore" | "privacy.decide" | "spend.record" | "log.export";
export const RBAC: Record<StaffRole, Permission[]> = {
  founder: ["staff.manage", "invite.create", "project.view", "ticket.update", "incident.manage", "release.approve", "release.deploy", "backup.restore", "privacy.decide", "spend.record", "log.export"],
  admin: ["staff.manage", "invite.create", "project.view", "ticket.update", "incident.manage", "release.approve", "release.deploy", "backup.restore", "privacy.decide", "spend.record", "log.export"],
  manager: ["invite.create", "project.view", "ticket.update", "incident.manage", "release.deploy", "spend.record", "log.export"],
  member: ["project.view", "ticket.update"],
  viewer: ["project.view"],
};
export const can = (role: StaffRole, p: Permission) => RBAC[role].includes(p);
export function loginStaff(a: StaffAccount | undefined, pw: string, totp: string, at = new Date()):
  { ok: true } | { ok: false; reason: string } {
  if (!a) return { ok: false, reason: "unknown account" };
  if (a.status !== "active") return { ok: false, reason: `account ${a.status}` };
  if (!verifyPassword(pw, a.passwordHash)) return { ok: false, reason: "wrong password" };
  if (a.mfaEnabled && !verifyTotp(a.totpSecret, totp, at)) return { ok: false, reason: "MFA code invalid" };
  return { ok: true };
}

// ---------- Invitations: temporary, single-use (access codes are NOT credentials) ----------
export interface Invitation {
  id: string; email: string; role: StaffRole; projectIds: string[];
  codeHash: string; hint: string; expiresAt: string; usedAt: string | null; revokedAt: string | null; createdBy: string;
}
export const hashInvite = (c: string) => createHash("sha256").update(c.trim().toUpperCase()).digest("hex");
export function inviteUsable(i: Invitation, email: string, at = new Date()): { ok: boolean; reason?: string } {
  if (i.revokedAt) return { ok: false, reason: "revoked" };
  if (i.usedAt) return { ok: false, reason: "already used (single-use)" };
  if (new Date(i.expiresAt) <= at) return { ok: false, reason: "expired" };
  if (i.email.toLowerCase() !== email.trim().toLowerCase()) return { ok: false, reason: "invitation is for a different email" };
  return { ok: true };
}

// ---------- Isolation: project + school scope, suspended school retained ----------
export interface SchoolRecord { id: string; projectId: string; name: string; status: "active" | "pilot" | "suspended" | "closed"; retainUntil: string | null }
export function staffCanSeeProject(a: StaffAccount, projectId: string): boolean {
  return a.status === "active" && (a.role === "founder" || a.role === "admin" || a.projectIds.includes(projectId));
}
export function visibleSchools(a: StaffAccount, schools: SchoolRecord[]): SchoolRecord[] {
  return schools.filter((s) => staffCanSeeProject(a, s.projectId));
}
/** Suspended/closed school: records retained read-only, no new writes, never deleted silently. */
export function schoolWriteAllowed(s: SchoolRecord): { ok: boolean; reason?: string } {
  if (s.status === "suspended" || s.status === "closed")
    return { ok: false, reason: `school ${s.status}: records retained read-only until ${s.retainUntil ?? "retention review"}` };
  return { ok: true };
}
export function ticketsInScope(a: StaffAccount, tickets: Ticket[]): Ticket[] {
  return tickets.filter((t) => staffCanSeeProject(a, t.projectId));
}

// ---------- Project ownership: deadline/status/dependencies/escalation ----------
export interface ProjectPlan {
  projectId: string; owner: string; deputy: string; status: "on_track" | "at_risk" | "blocked" | "done";
  deadline: string; dependencies: string[]; escalationTo: string; updatedAt: string;
}
export function planHealth(p: ProjectPlan, all: ProjectPlan[], at = new Date()) {
  const overdue = p.status !== "done" && new Date(p.deadline) < at;
  const blockedBy = p.dependencies.filter((d) => all.find((x) => x.projectId === d)?.status !== "done");
  return { overdue, blockedBy, escalate: overdue || p.status === "blocked",
    escalateTo: overdue || p.status === "blocked" ? p.escalationTo : null };
}

// ---------- Incidents ----------
export type Severity = "S1" | "S2" | "S3" | "S4";
export interface Incident {
  id: string; code: string; projectId: string; title: string; severity: Severity;
  owner: string; status: "open" | "acknowledged" | "mitigated" | "resolved" | "closed";
  createdAt: string; ackDueAt: string; resolveDueAt: string; acknowledgedAt: string | null;
  resolvedAt: string | null; resolution: string | null; followUp: string | null; followUpDueAt: string | null;
}
export const ACK_MIN: Record<Severity, number> = { S1: 15, S2: 60, S3: 240, S4: 1440 };
export const RESOLVE_H: Record<Severity, number> = { S1: 4, S2: 24, S3: 72, S4: 168 };
export function newIncident(input: Omit<Incident, "ackDueAt" | "resolveDueAt" | "acknowledgedAt" | "resolvedAt" | "resolution" | "followUp" | "followUpDueAt" | "status">): Incident {
  const t = new Date(input.createdAt).getTime();
  return { ...input, status: "open", ackDueAt: new Date(t + ACK_MIN[input.severity] * 60e3).toISOString(),
    resolveDueAt: new Date(t + RESOLVE_H[input.severity] * 36e5).toISOString(),
    acknowledgedAt: null, resolvedAt: null, resolution: null, followUp: null, followUpDueAt: null };
}
export function incidentEscalation(i: Incident, at = new Date(), onCall = "Founder (on-call)") {
  const ackOverdue = i.status === "open" && new Date(i.ackDueAt) < at;
  const resolveOverdue = !["resolved", "closed"].includes(i.status) && new Date(i.resolveDueAt) < at;
  const hourIst = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(at));
  const outOfHours = hourIst < 9 || hourIst >= 19;
  return { ackOverdue, resolveOverdue, outOfHours,
    escalateTo: ackOverdue || resolveOverdue ? (outOfHours && (i.severity === "S1" || i.severity === "S2") ? onCall : i.owner) : null };
}
export function resolveIncident(i: Incident, resolution: string, followUp: string, at = new Date()): { ok: boolean; reason?: string } {
  if (!resolution.trim()) return { ok: false, reason: "resolution required" };
  if ((i.severity === "S1" || i.severity === "S2") && !followUp.trim())
    return { ok: false, reason: "S1/S2 needs a follow-up action" };
  i.status = "resolved"; i.resolution = resolution.trim(); i.followUp = followUp.trim() || null;
  i.resolvedAt = at.toISOString();
  i.followUpDueAt = followUp.trim() ? new Date(at.getTime() + 7 * 864e5).toISOString() : null;
  return { ok: true };
}

// ---------- Releases: env/version/approval/rollback/history ----------
export interface Release {
  id: string; projectId: string; version: string; env: "staging" | "production";
  requestedBy: string; approvedBy: string | null;
  status: "pending_approval" | "approved" | "deploying" | "deployed" | "failed" | "rolled_back" | "rejected";
  previousVersion: string | null; createdAt: string; deployedAt: string | null; note: string;
}
export function approveRelease(r: Release, approver: StaffAccount): { ok: boolean; reason?: string } {
  if (!can(approver.role, "release.approve")) return { ok: false, reason: `${approver.role} cannot approve releases` };
  if (approver.name === r.requestedBy) return { ok: false, reason: "requester cannot approve own release" };
  if (r.status !== "pending_approval") return { ok: false, reason: `release is ${r.status}` };
  r.approvedBy = approver.name; r.status = "approved"; return { ok: true };
}
/** Deploy; on failure auto-rollback to previousVersion. Returns history entry text. */
export function deployRelease(r: Release, opts: { fail?: boolean; at?: Date } = {}): { ok: boolean; reason?: string; rolledBackTo?: string } {
  if (r.status !== "approved") return { ok: false, reason: `cannot deploy from ${r.status} (approval first)` };
  const at = opts.at ?? new Date();
  if (opts.fail) {
    r.status = "rolled_back"; r.note = `Deploy of ${r.version} failed → rolled back to ${r.previousVersion ?? "none"}`;
    return { ok: false, reason: "deployment failed", rolledBackTo: r.previousVersion ?? undefined };
  }
  r.status = "deployed"; r.deployedAt = at.toISOString(); return { ok: true };
}
export const currentVersion = (releases: Release[], projectId: string, env: Release["env"]) =>
  releases.filter((r) => r.projectId === projectId && r.env === env && r.status === "deployed")
    .sort((a, b) => (b.deployedAt ?? "").localeCompare(a.deployedAt ?? ""))[0]?.version ?? null;

// ---------- Edge cases: optimistic locking, idempotent spend, leaver, privacy hold ----------
export interface VersionedTicket extends Ticket { version: number }
export function updateTicketLocked(t: VersionedTicket, expectedVersion: number, patch: { status?: Ticket["status"]; assignee?: string }):
  { ok: true; version: number } | { ok: false; reason: string } {
  if (t.version !== expectedVersion)
    return { ok: false, reason: `conflict: ticket changed by someone else (v${t.version} ≠ expected v${expectedVersion}) — reload` };
  if (patch.status) t.status = patch.status;
  if (patch.assignee) t.assignee = patch.assignee;
  t.version += 1; t.updatedAt = new Date().toISOString();
  return { ok: true, version: t.version };
}
export interface SpendEntry { idempotencyKey: string; projectId: string; amountInr: number; label: string; at: string }
export function recordSpendIdempotent(ledger: SpendEntry[], e: SpendEntry): { ok: boolean; duplicate: boolean; totalInr: number } {
  const dup = ledger.some((x) => x.idempotencyKey === e.idempotencyKey);
  if (!dup) ledger.push(e);
  return { ok: true, duplicate: dup, totalInr: ledger.filter((x) => x.projectId === e.projectId).reduce((a, x) => a + x.amountInr, 0) };
}
/** Employee leaves/changes team: revoke + reassign every open ticket/incident, nothing orphaned. */
export function offboardStaff(a: StaffAccount, tickets: Ticket[], incidents: Incident[], reassignTo: string) {
  a.status = "left"; a.projectIds = [];
  const movedTickets = tickets.filter((t) => t.assignee === a.name && isOpenTicket(t));
  movedTickets.forEach((t) => { t.assignee = reassignTo; });
  const movedIncidents = incidents.filter((i) => i.owner === a.name && !["resolved", "closed"].includes(i.status));
  movedIncidents.forEach((i) => { i.owner = reassignTo; });
  return { movedTickets: movedTickets.map((t) => t.code), movedIncidents: movedIncidents.map((i) => i.code) };
}
export function privacyDeletionDecision(input: { legalHold: boolean; retentionUntil: string | null }, at = new Date()):
  { action: "delete" | "hold"; reason: string } {
  if (input.legalHold) return { action: "hold", reason: "legal/retention hold — deletion paused, requester informed, review date set" };
  if (input.retentionUntil && new Date(input.retentionUntil) > at)
    return { action: "hold", reason: `mandatory retention until ${input.retentionUntil.slice(0, 10)}` };
  return { action: "delete", reason: "no hold, retention expired — delete/anonymise and record proof" };
}

// ---------- Stale / partial connector data: never misleading zeros ----------
export interface Freshness { state: "fresh" | "stale" | "unavailable" | "partial"; label: string; lastGoodAt: string | null }
export function freshness(input: { fetchedAt: string | null; error?: string | null; partialFields?: string[] }, at = new Date()): Freshness {
  if (!input.fetchedAt) return { state: "unavailable", label: "Seniors unavailable — no data yet (not zero)", lastGoodAt: null };
  const ageMin = Math.round((at.getTime() - new Date(input.fetchedAt).getTime()) / 60e3);
  if (input.partialFields?.length)
    return { state: "partial", label: `Partial data — missing ${input.partialFields.join(", ")}; last good ${input.fetchedAt.slice(0, 16).replace("T", " ")} UTC`, lastGoodAt: input.fetchedAt };
  if (input.error || ageMin > 60)
    return { state: "stale", label: `Stale — last successful update ${input.fetchedAt.slice(0, 16).replace("T", " ")} UTC (${ageMin}m ago)${input.error ? `, refresh failed: ${input.error}` : ""}`, lastGoodAt: input.fetchedAt };
  return { state: "fresh", label: `Fresh — updated ${ageMin}m ago`, lastGoodAt: input.fetchedAt };
}

// ---------- Audit split: hash-chain ONLY critical; ordinary log separate ----------
const CRITICAL = [/access_code|invite|staff\.|login|mfa|break_glass|grant|spend|budget|release|deploy|rollback|backup|restore|privacy|offboard|revoke|denied|blocked/];
export const isCriticalEvent = (action: string) => CRITICAL.some((r) => r.test(action));
export interface OrdinaryLog { id: string; action: string; detail: string; actor: string; createdAt: string }
export const CHANNELS_NOTE = "Channels are conversation, not source of truth — decisions must land in tickets/incidents/releases.";
/** Non-vanity KPIs only (review trim). */
export const NON_VANITY_KPIS = [
  "Unresolved S1/S2 incidents", "Median first-response (tickets)", "SLA breaches",
  "Schools onboarded / active", "Connector uptime + data freshness", "Recurring cost vs cap", "Renewals due (90d)",
];
export function breakGlassReviewDue(grants: { expiresAt: string; reviewedAt?: string | null }[], at = new Date()) {
  return grants.filter((g) => new Date(g.expiresAt) < at && !g.reviewedAt).length;
}
