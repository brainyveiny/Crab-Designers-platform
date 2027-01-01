import { createHash, randomBytes, timingSafeEqual } from "crypto";

/** Phase 1 HQ layer — local/synthetic demo. Seniors live data connector is Phase 2. */
export type TicketType = "ticket" | "question" | "complaint" | "upgrade";
export type TicketPriority = "low" | "medium" | "high" | "urgent";
export type TicketStatus = "open" | "in_progress" | "waiting" | "resolved" | "closed";
export type ScopedRole = "project_admin" | "verifier" | "support" | "viewer";

export interface HqProject {
  id: string; slug: string; name: string; tagline: string; status: string;
  color: string; synthetic: true;
  metrics: { label: string; value: string; delta: string }[];
  updates: { title: string; detail: string; when: string }[];
}
export interface TicketComment { id: string; author: string; body: string; createdAt: string }
export interface Ticket {
  id: string; code: string; projectId: string; projectName: string;
  /** Phase 2b: Seniors tickets link to the school that raised them. */
  schoolId?: string | null; schoolName?: string | null;
  type: TicketType; title: string; detail: string; reporter: string; reporterRole: string;
  priority: TicketPriority; status: TicketStatus; assignee: string;
  createdAt: string; updatedAt: string; comments: TicketComment[];
  /** Phase 3: mandatory on complaint resolve/close. */ rootCause?: string | null;
}
export interface AccessCode {
  id: string; projectId: string; label: string; role: ScopedRole;
  codeHash: string; hint: string; expiresAt: string; revokedAt: string | null;
  maxUses: number; uses: number; createdBy: string; createdAt: string;
}
export interface ScopedMembership {
  id: string; projectId: string; userName: string; email: string; role: ScopedRole;
  source: "assigned" | "access_code"; grantedAt: string; expiresAt: string | null; revokedAt: string | null;
}
export interface AuditEvent { id: string; action: string; detail: string; actor: string; createdAt: string }

export const HQ_PROJECTS: HqProject[] = [
  {
    id: "seniors", slug: "seniors", name: "Seniors", status: "Pilot preparation", color: "#404040", synthetic: true,
    tagline: "School-aligned digital learning for Indian schools — students, teachers, parents & school admins in one place.",
    metrics: [
      { label: "Schools (demo)", value: "3", delta: "guided pilots" },
      { label: "Students (demo)", value: "1,240", delta: "+86 this week" },
      { label: "Teachers (demo)", value: "74", delta: "+5 new joins" },
      { label: "Parents (demo)", value: "980", delta: "79% linked" },
      { label: "Admissions (demo)", value: "86", delta: "12 pending" },
      { label: "Open tickets", value: "7", delta: "2 urgent/high" },
    ],
    updates: [
      { title: "Public page live", detail: "17B V3 page + responsive refinements verified live.", when: "31 Dec" },
      { title: "Pilot readiness", detail: "Terms/contact + backup/restore evidence still pending.", when: "Phase 2" },
      { title: "Connector next", detail: "Read-only Seniors data (schools/users/admissions) in Phase 2.", when: "Next" },
    ],
  },
  { id: "pratibha", slug: "pratibha-kannada", name: "Pratibha-kannada", status: "Active", color: "#737373", synthetic: true, tagline: "Kannada language & culture learning.", metrics: [{ label: "Open tickets", value: "1", delta: "demo" }], updates: [] },
  { id: "pulse", slug: "pulse", name: "Pulse Developer Platform", status: "Building", color: "#525252", synthetic: true, tagline: "Developer platform venture.", metrics: [{ label: "Open tickets", value: "1", delta: "demo" }], updates: [] },
];

const now = "2027-01-01T07:45:00.000Z";
export const SEED_TICKETS: Ticket[] = [
  { id: "t1", code: "SEN-104", projectId: "seniors", projectName: "Seniors", schoolId: "demo-school-1", schoolName: "Demo Public School (synthetic)", type: "complaint", title: "Parent cannot see Class X results", detail: "Demo complaint: results published by teacher, parent view empty. Verify school/role mapping.", reporter: "Demo Parent", reporterRole: "Parent", priority: "urgent", status: "open", assignee: "Unassigned", createdAt: now, updatedAt: now, comments: [{ id: "c1", author: "HQ", body: "Synthetic demo ticket — Phase 2 will sync real Seniors tickets.", createdAt: now }] },
  { id: "t2", code: "SEN-103", projectId: "seniors", projectName: "Seniors", schoolId: "demo-school-1", schoolName: "Demo Public School (synthetic)", type: "ticket", title: "Teacher login fails on school Wi-Fi", detail: "Demo: shared NAT, check rate-limit behaviour before pilot.", reporter: "Demo Teacher", reporterRole: "Teacher", priority: "high", status: "in_progress", assignee: "Priya Sharma", createdAt: now, updatedAt: now, comments: [] },
  { id: "t3", code: "SEN-102", projectId: "seniors", projectName: "Seniors", schoolId: "demo-school-2", schoolName: "Demo Vidyalaya (synthetic)", type: "question", title: "How are admissions approved?", detail: "School admin asks approval flow for new student joins.", reporter: "Demo School Admin", reporterRole: "School Admin", priority: "medium", status: "waiting", assignee: "Ravi Menon", createdAt: now, updatedAt: now, comments: [] },
  { id: "t4", code: "SEN-101", projectId: "seniors", projectName: "Seniors", schoolId: "demo-school-3", schoolName: "Demo International (synthetic)", type: "upgrade", title: "Request: timetable export for office", detail: "Upgrade request from demo school office.", reporter: "Demo School", reporterRole: "School Admin", priority: "low", status: "open", assignee: "Unassigned", createdAt: now, updatedAt: now, comments: [] },
  { id: "t5", code: "SEN-100", projectId: "seniors", projectName: "Seniors", schoolId: "demo-school-2", schoolName: "Demo Vidyalaya (synthetic)", type: "ticket", title: "Student assignment upload retry", detail: "Demo upload failed once, succeeded on retry.", reporter: "Demo Student", reporterRole: "Student", priority: "medium", status: "resolved", assignee: "Sara Okonkwo", createdAt: now, updatedAt: now, comments: [{ id: "c2", author: "Sara Okonkwo", body: "Verified in demo data.", createdAt: now }] },
  { id: "t6", code: "PRA-12", projectId: "pratibha", projectName: "Pratibha-kannada", type: "question", title: "Kannada audio for Class 6?", detail: "Demo question.", reporter: "Demo Teacher", reporterRole: "Teacher", priority: "low", status: "open", assignee: "Unassigned", createdAt: now, updatedAt: now, comments: [] },
  { id: "t7", code: "PUL-8", projectId: "pulse", projectName: "Pulse", type: "upgrade", title: "API key rotation reminder", detail: "Demo upgrade.", reporter: "Demo Dev", reporterRole: "Developer", priority: "medium", status: "open", assignee: "Unassigned", createdAt: now, updatedAt: now, comments: [] },
];

export function hashAccessCode(code: string): string {
  return createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}
export function generateAccessCode(projectSlug = "SEN"): string {
  const raw = randomBytes(6).toString("hex").toUpperCase();
  return `${projectSlug.toUpperCase().slice(0, 3)}-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}
export function verifyAccessCode(code: string, expectedHash: string): boolean {
  const a = Buffer.from(hashAccessCode(code)); const b = Buffer.from(expectedHash);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function isCodeUsable(c: AccessCode, at = new Date()): { ok: boolean; reason?: string } {
  if (c.revokedAt) return { ok: false, reason: "revoked" };
  if (new Date(c.expiresAt) <= at) return { ok: false, reason: "expired" };
  if (c.uses >= c.maxUses) return { ok: false, reason: "exhausted" };
  return { ok: true };
}
/** Scoped access: founder/admin see all; others only projects they are members of. */
export function canAccessProject(orgRole: string, memberships: ScopedMembership[], projectId: string, at = new Date()): boolean {
  if (orgRole === "founder" || orgRole === "admin") return true;
  return memberships.some((m) => m.projectId === projectId && !m.revokedAt && (!m.expiresAt || new Date(m.expiresAt) > at));
}
export function filterTickets(tickets: Ticket[], f: { projectId?: string; type?: string; status?: string; q?: string; schoolId?: string }): Ticket[] {
  return tickets.filter((t) =>
    (!f.projectId || f.projectId === "all" || t.projectId === f.projectId) &&
    (!f.schoolId || f.schoolId === "all" || t.schoolId === f.schoolId) &&
    (!f.type || f.type === "all" || t.type === f.type) &&
    (!f.status || f.status === "all" || t.status === f.status) &&
    (!f.q || `${t.code} ${t.title} ${t.detail} ${t.reporter} ${t.schoolName ?? ""}`.toLowerCase().includes(f.q.toLowerCase())));
}

/** Phase 2b: open = open/in_progress/waiting. Counts + list per school. */
export const isOpenTicket = (t: Ticket) => t.status === "open" || t.status === "in_progress" || t.status === "waiting";
export function openTicketsBySchool(tickets: Ticket[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of tickets) if (t.schoolId && isOpenTicket(t)) m.set(t.schoolId, (m.get(t.schoolId) ?? 0) + 1);
  return m;
}
export function ticketsForSchool(tickets: Ticket[], schoolId: string): Ticket[] {
  return tickets.filter((t) => t.schoolId === schoolId);
}
