import { createHash } from "crypto";
import type { Ticket } from "./phase1";
import { isOpenTicket } from "./phase1";

/**
 * Phase 3 — Top 10 from conglomerate research (local/synthetic demo).
 * 1 Control/data plane (Berkshire/Amazon)  2 Single-threaded owner (Amazon)
 * 3 Weekly input KPIs computed (Amazon)    4 Standards contract (Tata)
 * 5 Capped Other Bets (Alphabet)           6 Break-glass roster (NIST/DPDP)
 * 7 Hash-chained audit + access review (Berkshire)
 * 8 HQ cost allocation (Reliance)          9 Golden paths catalogue (Backstage/studios)
 * 10 Privacy/retention + ticket SLA/root-cause (DPDP/Amazon)
 */

// 1+2+5: project registry — one owner, plane, classification, cap
export type Stage = "core" | "other_bet" | "parked";
export interface RegistryProject {
  id: string; name: string; owner: string; // exactly one single-threaded owner
  stage: Stage; dataClassification: "student_pii" | "internal" | "public";
  dataPlane: string; // where operational data lives (never HQ)
  monthlyCapInr: number; spentInr: number; // Other-Bets guardrail
  killCriteria: string; graduateCriteria: string; nextDecision: string;
}
export const REGISTRY: RegistryProject[] = [
  { id: "seniors", name: "Seniors", owner: "Vamshi (founder)", stage: "core", dataClassification: "student_pii", dataPlane: "Seniors app DB (school-scoped RLS)", monthlyCapInr: 50000, spentInr: 18400, killCriteria: "No paying/pilot school after 2 terms", graduateCriteria: "5 live schools, SLA met 4 wks", nextDecision: "2027-02-01" },
  { id: "pratibha", name: "Pratibha-kannada", owner: "Priya Sharma", stage: "other_bet", dataClassification: "internal", dataPlane: "Pratibha app DB", monthlyCapInr: 8000, spentInr: 6200, killCriteria: "Cap hit 2 months, no users", graduateCriteria: "1k weekly learners", nextDecision: "2027-01-15" },
  { id: "pulse", name: "Pulse Developer Platform", owner: "Ravi Menon", stage: "other_bet", dataClassification: "internal", dataPlane: "Pulse app DB", monthlyCapInr: 8000, spentInr: 9100, killCriteria: "Over cap, no design partner", graduateCriteria: "3 paying teams", nextDecision: "2027-01-10" },
];
export function validateRegistry(ps: RegistryProject[]): string[] {
  const errs: string[] = [];
  for (const p of ps) {
    if (!p.owner.trim()) errs.push(`${p.id}: no single-threaded owner`);
    if (!p.dataPlane.trim()) errs.push(`${p.id}: no data plane declared`);
    if (p.monthlyCapInr <= 0) errs.push(`${p.id}: no budget cap`);
  }
  if (ps.filter((p) => p.stage === "core").length !== 1) errs.push("exactly one core project required");
  return errs;
}
/** 5: spend guardrail — over-cap spend is blocked, not warned. */
export function recordSpend(p: RegistryProject, amountInr: number): { ok: boolean; reason?: string; spentInr: number; pctOfCap: number } {
  if (amountInr <= 0) return { ok: false, reason: "amount must be positive", spentInr: p.spentInr, pctOfCap: pct(p) };
  if (p.spentInr + amountInr > p.monthlyCapInr)
    return { ok: false, reason: `blocked: would exceed ₹${p.monthlyCapInr} cap (kill/graduate review ${p.nextDecision})`, spentInr: p.spentInr, pctOfCap: pct(p) };
  const spentInr = p.spentInr + amountInr;
  return { ok: true, spentInr, pctOfCap: Math.round((spentInr / p.monthlyCapInr) * 100) };
}
const pct = (p: RegistryProject) => Math.round((p.spentInr / p.monthlyCapInr) * 100);
export const capStatus = (p: RegistryProject) => pct(p) > 100 ? "over_cap" : pct(p) >= 80 ? "near_cap" : "ok";

// 4: Tata-style standards contract — every project signs; critical gaps block "live"
export interface Standard { key: string; label: string; critical: boolean }
export const CRAB_STANDARDS: Standard[] = [
  { key: "privacy", label: "Privacy: minimisation, no ads/tracking of children, DPA per customer", critical: true },
  { key: "security", label: "Security: scoped access, MFA, audit log, backups tested", critical: true },
  { key: "support_sla", label: "Support SLA + ticket workflow with root-cause on complaints", critical: true },
  { key: "data_defs", label: "Data definitions: KPI dictionary, counts computed not typed", critical: false },
  { key: "design", label: "Design system + accessibility baseline", critical: false },
  { key: "finance", label: "Monthly cash + HQ cost allocation visible", critical: false },
];
export type Signoffs = Record<string, Record<string, boolean>>; // projectId -> standardKey -> signed
export const SEED_SIGNOFFS: Signoffs = {
  seniors: { privacy: true, security: true, support_sla: true, data_defs: true, design: true, finance: false },
  pratibha: { privacy: true, security: false, support_sla: false, data_defs: true, design: true, finance: false },
  pulse: { privacy: true, security: true, support_sla: false, data_defs: false, design: false, finance: true },
};
export function standardsScore(projectId: string, s: Signoffs) {
  const signed = CRAB_STANDARDS.filter((x) => s[projectId]?.[x.key]);
  const criticalMissing = CRAB_STANDARDS.filter((x) => x.critical && !s[projectId]?.[x.key]).map((x) => x.key);
  return { signed: signed.length, total: CRAB_STANDARDS.length, criticalMissing, canGoLive: criticalMissing.length === 0 };
}

// 3+10: KPI definitions + computed snapshots; SLA clocks
export const SLA_HOURS: Record<Ticket["priority"], number> = { urgent: 4, high: 24, medium: 72, low: 168 };
export const slaDueAt = (t: Ticket) => new Date(new Date(t.createdAt).getTime() + SLA_HOURS[t.priority] * 36e5).toISOString();
export const slaBreached = (t: Ticket, at = new Date()) => isOpenTicket(t) && new Date(slaDueAt(t)) < at;
/** Complaints cannot close without a root-cause tag (Amazon narrative, shrunk). */
export function canCloseTicket(t: Ticket, rootCause?: string): { ok: boolean; reason?: string } {
  if (t.type === "complaint" && !(rootCause?.trim() || t.rootCause?.trim()))
    return { ok: false, reason: "complaint needs a root-cause tag before resolve/close" };
  return { ok: true };
}
export interface KpiDef { key: string; label: string; unit: string; definition: string; target: string }
export const KPI_DEFS: KpiDef[] = [
  { key: "active_schools_7d", label: "Active schools (7d)", unit: "schools", definition: "Schools with activity in last 7 days, computed from Seniors snapshot", target: "all live schools" },
  { key: "open_tickets", label: "Open tickets", unit: "tickets", definition: "open+in_progress+waiting, computed from ticket store", target: "falling weekly" },
  { key: "sla_breaches", label: "SLA breaches", unit: "tickets", definition: "Open tickets past priority SLA clock", target: "0" },
  { key: "complaints_per_100", label: "Complaints /100 students", unit: "rate", definition: "Open complaints ÷ students ×100, computed", target: "<0.5" },
  { key: "admissions_pending", label: "Admissions pending", unit: "joins", definition: "Pending admissions from snapshot, computed", target: "<20" },
];
export function computeKpis(input: { tickets: Ticket[]; students: number; activeSchools: number; admissionsPending: number }, at = new Date()) {
  const open = input.tickets.filter(isOpenTicket);
  const complaints = open.filter((t) => t.type === "complaint").length;
  return {
    active_schools_7d: input.activeSchools,
    open_tickets: open.length,
    sla_breaches: open.filter((t) => slaBreached(t, at)).length,
    complaints_per_100: input.students ? Math.round((complaints / input.students) * 10000) / 100 : 0,
    admissions_pending: input.admissionsPending,
    computedAt: at.toISOString(), source: "computed — never typed",
  };
}

// 6: break-glass roster access — ticket-linked, school-scoped, time-boxed, audited
export interface AccessGrant {
  id: string; person: string; schoolId: string; ticketCode: string; reason: string;
  startsAt: string; expiresAt: string; approvedBy: string; revokedAt: string | null; views: number;
}
export function validateGrantRequest(r: { ticketCode?: string; reason?: string; hours?: number; schoolId?: string }): { ok: boolean; reason?: string } {
  if (!r.schoolId) return { ok: false, reason: "school scope required" };
  if (!r.ticketCode?.trim()) return { ok: false, reason: "break-glass must link to a ticket" };
  if (!r.reason || r.reason.trim().length < 10) return { ok: false, reason: "reason required (min 10 chars)" };
  if (!r.hours || r.hours < 1 || r.hours > 8) return { ok: false, reason: "grant must be 1–8 hours" };
  return { ok: true };
}
export const grantUsable = (g: AccessGrant, schoolId: string, at = new Date()) =>
  g.schoolId === schoolId && !g.revokedAt && new Date(g.startsAt) <= at && new Date(g.expiresAt) > at;

// 7: hash-chained append-only audit (tamper-evident) + access review
export interface ChainedAudit { seq: number; action: string; detail: string; actor: string; createdAt: string; prevHash: string; hash: string; projectId?: string; category?: string }
export function chainAppend(chain: ChainedAudit[], e: { action: string; detail: string; actor: string; createdAt?: string; projectId?: string; category?: string }): ChainedAudit {
  const prevHash = chain.length ? chain[chain.length - 1].hash : "GENESIS";
  const base = { seq: chain.length + 1, ...e, createdAt: e.createdAt ?? new Date().toISOString(), prevHash };
  const hash = createHash("sha256").update(JSON.stringify(base)).digest("hex");
  const rec = { ...base, hash }; chain.push(rec); return rec;
}
export function verifyChain(chain: ChainedAudit[]): { ok: boolean; brokenAt?: number } {
  let prev = "GENESIS";
  for (const e of chain) {
    const { hash, ...base } = e;
    if (e.prevHash !== prev || createHash("sha256").update(JSON.stringify(base)).digest("hex") !== hash)
      return { ok: false, brokenAt: e.seq };
    prev = hash;
  }
  return { ok: true };
}
export const accessReviewDue = (lastReviewIso: string, at = new Date()) =>
  at.getTime() - new Date(lastReviewIso).getTime() > 30 * 864e5;

// 8: HQ cost allocation — largest-remainder, sums exactly to total
export function allocateHqCost(totalInr: number, weights: { projectId: string; weight: number }[]) {
  const sumW = weights.reduce((a, w) => a + w.weight, 0) || 1;
  const raw = weights.map((w) => ({ projectId: w.projectId, exact: (totalInr * w.weight) / sumW }));
  const floored = raw.map((r) => ({ ...r, amount: Math.floor(r.exact), rem: r.exact - Math.floor(r.exact) }));
  let left = totalInr - floored.reduce((a, r) => a + r.amount, 0);
  for (const r of [...floored].sort((a, b) => b.rem - a.rem)) { if (left-- <= 0) break; r.amount += 1; }
  return floored.map(({ projectId, amount }) => ({ projectId, amountInr: amount }));
}

// 9: golden-path templates + catalogue health
export interface GoldenPath { id: string; name: string; steps: string[] }
export const GOLDEN_PATHS: GoldenPath[] = [
  { id: "new_project", name: "New Crab project", steps: ["Registry row + single owner + cap", "Standards contract signed", "Scoped access + audit on", "KPI definitions + weekly review", "Privacy/data classification declared"] },
  { id: "school_onboarding", name: "School onboarding", steps: ["DPA signed (school = fiduciary)", "Admin accounts + roster import (minimised)", "Classes/teachers verified", "Ticket channel tested", "Go-live checklist + owner sign-off"] },
  { id: "incident", name: "Incident / complaint spike", steps: ["Ticket S1 + owner paged", "1-page narrative", "Root-cause tag", "Prevention action + date"] },
];
export function catalogueHealth(p: RegistryProject, s: Signoffs, at = new Date()) {
  const std = standardsScore(p.id, s);
  const checks = [!!p.owner, std.canGoLive, capStatus(p) !== "over_cap", new Date(p.nextDecision) >= at];
  return { score: Math.round((checks.filter(Boolean).length / checks.length) * 100), checks: { owner: checks[0], standards: checks[1], withinCap: checks[2], decisionCurrent: checks[3] } };
}

// 10: privacy requests + retention (metadata only in HQ)
export interface PrivacyRequest { id: string; schoolId: string; schoolName: string; type: "access" | "correction" | "deletion" | "consent_withdrawal"; status: "open" | "in_progress" | "closed"; receivedAt: string; dueAt: string }
export const privacyDueAt = (receivedIso: string) => new Date(new Date(receivedIso).getTime() + 30 * 864e5).toISOString(); // internal target; confirm statutory with counsel
export const privacyOverdue = (r: PrivacyRequest, at = new Date()) => r.status !== "closed" && new Date(r.dueAt) < at;
export const RETENTION = [
  { data: "Student roster (data plane)", rule: "Academic year + 1 year, then delete/anonymise", owner: "Seniors" },
  { data: "Tickets & complaints", rule: "3 years (support history), then anonymise", owner: "HQ" },
  { data: "Audit log", rule: "5 years, append-only", owner: "HQ" },
  { data: "Break-glass grants", rule: "Expire ≤8h; grant record kept with audit", owner: "HQ" },
];
