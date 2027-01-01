/**
 * Phase 2 — read-only Seniors connector (LOCAL ONLY).
 *
 * Designer Studio (Crab HQ) reads Seniors operational data through this
 * interface. It NEVER writes to Seniors: no control actions, no mutations.
 * Control actions are a later phase and need their own audit design.
 *
 * Adapters:
 *  - DemoSeniorsAdapter (default): synthetic data, always labelled demo.
 *  - HttpSeniorsAdapter: GET-only against an env-configured Seniors HQ
 *    endpoint with a server-only bearer token. No secrets in code.
 *
 * Fail-closed: a misconfigured HTTP mode, a non-HTTPS endpoint, an auth
 * failure, a timeout, or a malformed payload all produce an explicit error
 * state with NO data — demo numbers are never silently substituted for real
 * ones, and real numbers are never shown to a non-scoped viewer (the service
 * layer checks scoped access before calling the adapter).
 */

export type SeniorsRole = "student" | "teacher" | "parent" | "school_admin";

export interface SeniorsSchool {
  id: string;
  name: string;
  city: string;
  status: "pilot" | "onboarding" | "active" | "paused";
  students: number;
  teachers: number;
  parentsLinked: number;
  /** Phase 2b per-school detail. */
  admins: number;
  classes: number;
  admissionsPending: number;
  lastActivityAt: string;
}

/**
 * Phase 2b basic roster preview — "who is there", NOT in-depth records.
 * Privacy guardrails (enforced in validateSnapshot):
 *  - display name + role + class/subject + status + last-active ONLY
 *  - NO email, phone, address, DOB, fees, grades, attendance or health data;
 *    a payload carrying contact fields is rejected, not silently stripped
 *  - preview is capped (ROSTER_PREVIEW_CAP per school) — full rosters stay
 *    in Seniors / the school's own admin, never bulk-exported to HQ
 *  - student names should be first name + surname initial from Seniors side
 */
export interface SeniorsRosterEntry {
  id: string;
  schoolId: string;
  name: string;
  role: SeniorsRole;
  /** Class/section for students & parents, subject/department for teachers. */
  classOrSubject: string;
  status: "active" | "invited" | "inactive";
  lastActiveAt: string | null;
}
export const ROSTER_PREVIEW_CAP = 50;

export interface SeniorsAdmission {
  id: string;
  schoolId: string | null;
  schoolName: string;
  role: SeniorsRole;
  /** Display label only — never expose raw student PII in HQ lists. */
  label: string;
  status: "pending" | "approved" | "rejected";
  requestedAt: string;
}

export interface SeniorsPilotRequest {
  id: string;
  schoolName: string;
  city: string;
  contactRole: string;
  status: "new" | "contacted" | "demo_scheduled" | "converted" | "declined";
  requestedAt: string;
}

export interface SeniorsActivityEvent {
  id: string;
  kind: "admission" | "new_join" | "pilot_request" | "login" | "content" | "system";
  detail: string;
  schoolId: string | null;
  schoolName: string | null;
  at: string;
}

export interface SeniorsSnapshot {
  /** "demo" = synthetic local data. "live" = fetched from Seniors endpoint. */
  source: "demo" | "live";
  generatedAt: string;
  totals: {
    schools: number;
    students: number;
    teachers: number;
    parents: number;
    schoolAdmins: number;
    admissionsPending: number;
    newJoins7d: number;
    pilotRequestsOpen: number;
  };
  usersByRole: { role: SeniorsRole; count: number; active7d: number }[];
  schools: SeniorsSchool[];
  rosterPreview: SeniorsRosterEntry[];
  admissions: SeniorsAdmission[];
  pilotRequests: SeniorsPilotRequest[];
  activity: SeniorsActivityEvent[];
}

export interface SeniorsConnector {
  readonly mode: "demo" | "http";
  /** Read-only. Implementations must not mutate Seniors in any way. */
  fetchSnapshot(signal?: AbortSignal): Promise<SeniorsSnapshot>;
}

export class SeniorsConnectorError extends Error {
  constructor(
    public code:
      | "not_configured"
      | "insecure_endpoint"
      | "unauthorized"
      | "timeout"
      | "http_error"
      | "invalid_payload"
      | "network",
    message: string,
  ) {
    super(message);
    this.name = "SeniorsConnectorError";
  }
}

/* ------------------------------------------------------------------ config */

export interface SeniorsConnectorConfig {
  mode: "demo" | "http";
  baseUrl: string | null;
  /** Server-only. Never log, never send to the client. */
  token: string | null;
  timeoutMs: number;
  cacheTtlMs: number;
}

const clampInt = (raw: string | undefined, fallback: number, min: number, max: number) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
};

/**
 * Env contract (server-only, set in .env.local / deployment secrets):
 *   SENIORS_CONNECTOR_MODE=demo|http        (default: demo)
 *   SENIORS_API_BASE_URL=https://…          (required for http)
 *   SENIORS_API_TOKEN=…                     (required for http, read-only scope)
 *   SENIORS_CONNECTOR_TIMEOUT_MS=5000       (optional, 500–30000)
 *   SENIORS_CONNECTOR_CACHE_TTL_MS=60000    (optional, 0–900000)
 */
export function readConnectorConfig(
  env: Record<string, string | undefined> = process.env,
): SeniorsConnectorConfig {
  const mode = env.SENIORS_CONNECTOR_MODE === "http" ? "http" : "demo";
  return {
    mode,
    baseUrl: env.SENIORS_API_BASE_URL?.trim() || null,
    token: env.SENIORS_API_TOKEN?.trim() || null,
    timeoutMs: clampInt(env.SENIORS_CONNECTOR_TIMEOUT_MS, 5000, 500, 30000),
    cacheTtlMs: clampInt(env.SENIORS_CONNECTOR_CACHE_TTL_MS, 60000, 0, 900000),
  };
}

export function assertHttpConfig(cfg: SeniorsConnectorConfig): { baseUrl: string; token: string } {
  if (!cfg.baseUrl || !cfg.token) {
    throw new SeniorsConnectorError(
      "not_configured",
      "SENIORS_API_BASE_URL and SENIORS_API_TOKEN must both be set for http mode.",
    );
  }
  let url: URL;
  try {
    url = new URL(cfg.baseUrl);
  } catch {
    throw new SeniorsConnectorError("not_configured", "SENIORS_API_BASE_URL is not a valid URL.");
  }
  const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !isLocal) {
    throw new SeniorsConnectorError(
      "insecure_endpoint",
      "Seniors endpoint must be HTTPS (http allowed only for localhost).",
    );
  }
  return { baseUrl: cfg.baseUrl.replace(/\/+$/, ""), token: cfg.token };
}

/* ------------------------------------------------------------- demo adapter */

const DEMO_SNAPSHOT: SeniorsSnapshot = {
  source: "demo",
  generatedAt: "2027-01-01T08:00:00.000Z",
  totals: {
    schools: 3, students: 1240, teachers: 74, parents: 980, schoolAdmins: 6,
    admissionsPending: 12, newJoins7d: 91, pilotRequestsOpen: 4,
  },
  usersByRole: [
    { role: "student", count: 1240, active7d: 1018 },
    { role: "teacher", count: 74, active7d: 69 },
    { role: "parent", count: 980, active7d: 612 },
    { role: "school_admin", count: 6, active7d: 6 },
  ],
  schools: [
    { id: "demo-school-1", name: "Demo Public School (synthetic)", city: "Bengaluru", status: "pilot", students: 620, teachers: 38, parentsLinked: 505, admins: 3, classes: 24, admissionsPending: 7, lastActivityAt: "2027-01-01T07:40:00.000Z" },
    { id: "demo-school-2", name: "Demo Vidyalaya (synthetic)", city: "Mysuru", status: "pilot", students: 410, teachers: 24, parentsLinked: 318, admins: 2, classes: 18, admissionsPending: 4, lastActivityAt: "2027-01-01T06:15:00.000Z" },
    { id: "demo-school-3", name: "Demo International (synthetic)", city: "Hubballi", status: "onboarding", students: 210, teachers: 12, parentsLinked: 157, admins: 1, classes: 9, admissionsPending: 1, lastActivityAt: "2026-12-31T15:02:00.000Z" },
  ],
  rosterPreview: [
    // Synthetic basic roster — name/role/class-or-subject/status only, no contact data.
    { id: "demo-r1", schoolId: "demo-school-1", name: "Aarav S. (demo)", role: "student", classOrSubject: "Class X-A", status: "active", lastActiveAt: "2027-01-01T07:30:00.000Z" },
    { id: "demo-r2", schoolId: "demo-school-1", name: "Meera K. (demo)", role: "student", classOrSubject: "Class IX-B", status: "active", lastActiveAt: "2027-01-01T07:05:00.000Z" },
    { id: "demo-r3", schoolId: "demo-school-1", name: "Rohan P. (demo)", role: "student", classOrSubject: "Class VIII-A", status: "invited", lastActiveAt: null },
    { id: "demo-r4", schoolId: "demo-school-1", name: "Anitha Rao (demo)", role: "teacher", classOrSubject: "Science · Class X", status: "active", lastActiveAt: "2027-01-01T07:40:00.000Z" },
    { id: "demo-r5", schoolId: "demo-school-1", name: "Vikram Shetty (demo)", role: "teacher", classOrSubject: "Mathematics · Class IX-X", status: "active", lastActiveAt: "2026-12-31T16:20:00.000Z" },
    { id: "demo-r6", schoolId: "demo-school-1", name: "Parent of Aarav S. (demo)", role: "parent", classOrSubject: "Class X-A", status: "active", lastActiveAt: "2026-12-31T19:10:00.000Z" },
    { id: "demo-r7", schoolId: "demo-school-1", name: "School Office (demo)", role: "school_admin", classOrSubject: "Administration", status: "active", lastActiveAt: "2027-01-01T07:15:00.000Z" },
    { id: "demo-r8", schoolId: "demo-school-2", name: "Diya N. (demo)", role: "student", classOrSubject: "Class X-C", status: "active", lastActiveAt: "2027-01-01T06:50:00.000Z" },
    { id: "demo-r9", schoolId: "demo-school-2", name: "Kiran M. (demo)", role: "student", classOrSubject: "Class VII-A", status: "active", lastActiveAt: "2026-12-31T15:45:00.000Z" },
    { id: "demo-r10", schoolId: "demo-school-2", name: "Latha Kumar (demo)", role: "teacher", classOrSubject: "English · Class VIII-X", status: "active", lastActiveAt: "2027-01-01T06:15:00.000Z" },
    { id: "demo-r11", schoolId: "demo-school-2", name: "Principal Office (demo)", role: "school_admin", classOrSubject: "Administration", status: "active", lastActiveAt: "2026-12-31T17:30:00.000Z" },
    { id: "demo-r12", schoolId: "demo-school-3", name: "Ishaan V. (demo)", role: "student", classOrSubject: "Class VI-B", status: "invited", lastActiveAt: null },
    { id: "demo-r13", schoolId: "demo-school-3", name: "Sara Thomas (demo)", role: "teacher", classOrSubject: "Social Science · Class VI-VIII", status: "active", lastActiveAt: "2026-12-31T14:02:00.000Z" },
  ],
  admissions: [
    { id: "demo-adm-1", schoolId: "demo-school-1", schoolName: "Demo Public School (synthetic)", role: "student", label: "Class X admission request", status: "pending", requestedAt: "2027-01-01T07:12:00.000Z" },
    { id: "demo-adm-2", schoolId: "demo-school-2", schoolName: "Demo Vidyalaya (synthetic)", role: "teacher", label: "Science teacher join", status: "pending", requestedAt: "2026-12-31T16:44:00.000Z" },
    { id: "demo-adm-3", schoolId: "demo-school-3", schoolName: "Demo International (synthetic)", role: "parent", label: "Parent link request", status: "approved", requestedAt: "2026-12-31T11:20:00.000Z" },
  ],
  pilotRequests: [
    { id: "demo-pilot-1", schoolName: "Demo Heights School (synthetic)", city: "Bengaluru", contactRole: "Principal", status: "new", requestedAt: "2027-01-01T05:30:00.000Z" },
    { id: "demo-pilot-2", schoolName: "Demo Central School (synthetic)", city: "Mangaluru", contactRole: "Correspondent", status: "demo_scheduled", requestedAt: "2026-12-30T10:05:00.000Z" },
  ],
  activity: [
    { id: "demo-act-1", kind: "new_join", detail: "86 students joined this week (demo)", schoolId: "demo-school-1", schoolName: "Demo Public School (synthetic)", at: "2027-01-01T07:40:00.000Z" },
    { id: "demo-act-2", kind: "pilot_request", detail: "New pilot request received (demo)", schoolId: null, schoolName: "Demo Heights School (synthetic)", at: "2027-01-01T05:30:00.000Z" },
    { id: "demo-act-3", kind: "admission", detail: "12 admissions awaiting school approval (demo)", schoolId: null, schoolName: null, at: "2026-12-31T18:00:00.000Z" },
  ],
};

export class DemoSeniorsAdapter implements SeniorsConnector {
  readonly mode = "demo" as const;
  async fetchSnapshot(): Promise<SeniorsSnapshot> {
    return structuredClone(DEMO_SNAPSHOT);
  }
}

/* ------------------------------------------------------------- http adapter */

type FetchFn = typeof fetch;

/**
 * Expected Seniors-side contract (to implement in seniors-crab, read-only):
 *   GET {SENIORS_API_BASE_URL}/api/hq/seniors/snapshot
 *   Authorization: Bearer <SENIORS_API_TOKEN>   (read-only HQ scope)
 *   200 → SeniorsSnapshot JSON (source may be omitted; forced to "live" here)
 * The token must be scoped to this single read endpoint — never a general
 * admin/session credential — so a leak cannot mutate Seniors.
 */
export class HttpSeniorsAdapter implements SeniorsConnector {
  readonly mode = "http" as const;
  private readonly baseUrl: string;
  private readonly token: string;

  constructor(
    cfg: SeniorsConnectorConfig,
    private readonly fetchFn: FetchFn = fetch,
  ) {
    const ok = assertHttpConfig(cfg); // throws → fail closed at construction
    this.baseUrl = ok.baseUrl;
    this.token = ok.token;
  }

  async fetchSnapshot(signal?: AbortSignal): Promise<SeniorsSnapshot> {
    let res: Response;
    try {
      res = await this.fetchFn(`${this.baseUrl}/api/hq/seniors/snapshot`, {
        method: "GET",
        headers: { Authorization: `Bearer ${this.token}`, Accept: "application/json" },
        cache: "no-store",
        signal,
      });
    } catch (err) {
      if (err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError")) {
        throw new SeniorsConnectorError("timeout", "Seniors endpoint timed out.");
      }
      throw new SeniorsConnectorError("network", "Could not reach the Seniors endpoint.");
    }
    if (res.status === 401 || res.status === 403) {
      throw new SeniorsConnectorError("unauthorized", "Seniors endpoint rejected the HQ token.");
    }
    if (!res.ok) {
      throw new SeniorsConnectorError("http_error", `Seniors endpoint returned HTTP ${res.status}.`);
    }
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      throw new SeniorsConnectorError("invalid_payload", "Seniors endpoint did not return JSON.");
    }
    return validateSnapshot(body);
  }
}

export function createSeniorsConnector(
  cfg: SeniorsConnectorConfig,
  fetchFn?: FetchFn,
): SeniorsConnector {
  return cfg.mode === "http" ? new HttpSeniorsAdapter(cfg, fetchFn) : new DemoSeniorsAdapter();
}

/* --------------------------------------------------------------- validation */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
const str = (v: unknown): string | null => (typeof v === "string" && v.length > 0 ? v : null);
const arr = (v: unknown): unknown[] | null => (Array.isArray(v) ? v : null);

const ROLES: SeniorsRole[] = ["student", "teacher", "parent", "school_admin"];

/** Strict shape check — any deviation fails closed instead of rendering junk. */
export function validateSnapshot(body: unknown): SeniorsSnapshot {
  const bad = () => {
    throw new SeniorsConnectorError("invalid_payload", "Seniors snapshot payload failed validation.");
  };
  if (!isRecord(body)) bad();
  const b = body as Record<string, unknown>;
  const totals = isRecord(b.totals) ? b.totals : bad();
  const totalKeys = [
    "schools", "students", "teachers", "parents", "schoolAdmins",
    "admissionsPending", "newJoins7d", "pilotRequestsOpen",
  ] as const;
  const totalsOut = {} as SeniorsSnapshot["totals"];
  for (const k of totalKeys) {
    const v = num((totals as Record<string, unknown>)[k]);
    if (v === null) bad();
    totalsOut[k] = v as number;
  }
  const generatedAt = str(b.generatedAt) ?? bad();

  const usersRaw = arr(b.usersByRole) ?? bad();
  const usersByRole = (usersRaw as unknown[]).map((u) => {
    if (!isRecord(u) || !ROLES.includes(u.role as SeniorsRole)) bad();
    const count = num((u as Record<string, unknown>).count);
    const active7d = num((u as Record<string, unknown>).active7d);
    if (count === null || active7d === null) bad();
    return { role: (u as Record<string, unknown>).role as SeniorsRole, count: count!, active7d: active7d! };
  });

  const mapList = <T,>(raw: unknown, fn: (r: Record<string, unknown>) => T | null): T[] => {
    const list = arr(raw) ?? bad();
    return (list as unknown[]).map((item) => {
      if (!isRecord(item)) bad();
      const out = fn(item as Record<string, unknown>);
      if (out === null) bad();
      return out as T;
    });
  };

  const schools = mapList<SeniorsSchool>(b.schools, (r) => {
    const [id, name, city, status, lastActivityAt] = [str(r.id), str(r.name), str(r.city), str(r.status), str(r.lastActivityAt)];
    const [students, teachers, parentsLinked] = [num(r.students), num(r.teachers), num(r.parentsLinked)];
    // Phase 2b counts: required in new payloads, default 0 for older ones.
    const admins = r.admins === undefined ? 0 : num(r.admins);
    const classes = r.classes === undefined ? 0 : num(r.classes);
    const admissionsPending = r.admissionsPending === undefined ? 0 : num(r.admissionsPending);
    if (!id || !name || !city || !lastActivityAt || students === null || teachers === null || parentsLinked === null) return null;
    if (admins === null || classes === null || admissionsPending === null) return null;
    if (!["pilot", "onboarding", "active", "paused"].includes(status ?? "")) return null;
    return { id, name, city, status: status as SeniorsSchool["status"], students, teachers, parentsLinked, admins, classes, admissionsPending, lastActivityAt };
  });

  // Roster preview: optional for older payloads; strict privacy when present.
  const CONTACT_KEYS = ["email", "phone", "mobile", "address", "dob", "dateOfBirth", "fee", "fees", "grade", "grades", "marks", "attendance", "health", "password"];
  const rosterRaw = b.rosterPreview === undefined ? [] : b.rosterPreview;
  const rosterPreview = mapList<SeniorsRosterEntry>(rosterRaw, (r) => {
    if (CONTACT_KEYS.some((k) => k in r)) return null; // reject, never strip-and-show
    const [id, schoolId, name, classOrSubject, status] = [str(r.id), str(r.schoolId), str(r.name), str(r.classOrSubject), str(r.status)];
    if (!id || !schoolId || !name || name.length > 80 || !classOrSubject) return null;
    if (!ROLES.includes(r.role as SeniorsRole)) return null;
    if (!["active", "invited", "inactive"].includes(status ?? "")) return null;
    const lastActiveAt = r.lastActiveAt === null || r.lastActiveAt === undefined ? null : str(r.lastActiveAt);
    if (r.lastActiveAt != null && !lastActiveAt) return null;
    return { id, schoolId, name, role: r.role as SeniorsRole, classOrSubject, status: status as SeniorsRosterEntry["status"], lastActiveAt };
  });
  const perSchool = new Map<string, number>();
  for (const e of rosterPreview) {
    const n = (perSchool.get(e.schoolId) ?? 0) + 1;
    if (n > ROSTER_PREVIEW_CAP) bad(); // preview cap — no bulk roster export to HQ
    perSchool.set(e.schoolId, n);
  }

  const admissions = mapList<SeniorsAdmission>(b.admissions, (r) => {
    const [id, schoolName, label, status, requestedAt] = [str(r.id), str(r.schoolName), str(r.label), str(r.status), str(r.requestedAt)];
    if (!id || !schoolName || !label || !requestedAt || !ROLES.includes(r.role as SeniorsRole)) return null;
    if (!["pending", "approved", "rejected"].includes(status ?? "")) return null;
    return { id, schoolId: typeof r.schoolId === "string" && r.schoolId ? r.schoolId : null, schoolName, role: r.role as SeniorsRole, label, status: status as SeniorsAdmission["status"], requestedAt };
  });

  const pilotRequests = mapList<SeniorsPilotRequest>(b.pilotRequests, (r) => {
    const [id, schoolName, city, contactRole, status, requestedAt] =
      [str(r.id), str(r.schoolName), str(r.city), str(r.contactRole), str(r.status), str(r.requestedAt)];
    if (!id || !schoolName || !city || !contactRole || !requestedAt) return null;
    if (!["new", "contacted", "demo_scheduled", "converted", "declined"].includes(status ?? "")) return null;
    return { id, schoolName, city, contactRole, status: status as SeniorsPilotRequest["status"], requestedAt };
  });

  const activity = mapList<SeniorsActivityEvent>(b.activity, (r) => {
    const [id, kind, detail, at] = [str(r.id), str(r.kind), str(r.detail), str(r.at)];
    if (!id || !detail || !at) return null;
    if (!["admission", "new_join", "pilot_request", "login", "content", "system"].includes(kind ?? "")) return null;
    return {
      id, kind: kind as SeniorsActivityEvent["kind"], detail, at,
      schoolId: typeof r.schoolId === "string" && r.schoolId ? r.schoolId : null,
      schoolName: typeof r.schoolName === "string" ? r.schoolName : null,
    };
  });

  // Source is asserted by us, never trusted from the wire.
  return { source: "live", generatedAt: generatedAt as string, totals: totalsOut, usersByRole, schools, rosterPreview, admissions, pilotRequests, activity };
}

/* ------------------------------------------------- Phase 2b school helpers */

export type SchoolSort = "students" | "teachers" | "name" | "recent" | "tickets";

/** Search (name/city) + sort schools for the HQ list. Pure, testable. */
export function searchSortSchools(
  schools: SeniorsSchool[],
  opts: { q?: string; sort?: string; openTicketsBySchool?: Map<string, number> } = {},
): SeniorsSchool[] {
  const q = (opts.q ?? "").trim().toLowerCase();
  const filtered = q
    ? schools.filter((sc) => `${sc.name} ${sc.city} ${sc.status}`.toLowerCase().includes(q))
    : [...schools];
  const sort = (opts.sort ?? "students") as SchoolSort;
  const by: Record<SchoolSort, (a: SeniorsSchool, b: SeniorsSchool) => number> = {
    students: (a, b) => b.students - a.students,
    teachers: (a, b) => b.teachers - a.teachers,
    name: (a, b) => a.name.localeCompare(b.name),
    recent: (a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt),
    tickets: (a, b) =>
      (opts.openTicketsBySchool?.get(b.id) ?? 0) - (opts.openTicketsBySchool?.get(a.id) ?? 0),
  };
  return filtered.sort(by[sort] ?? by.students);
}

export function rosterForSchool(snap: SeniorsSnapshot, schoolId: string, role?: string): SeniorsRosterEntry[] {
  return snap.rosterPreview.filter(
    (e) => e.schoolId === schoolId && (!role || role === "all" || e.role === role),
  );
}
export function admissionsForSchool(snap: SeniorsSnapshot, schoolId: string): SeniorsAdmission[] {
  return snap.admissions.filter((a) => a.schoolId === schoolId);
}
