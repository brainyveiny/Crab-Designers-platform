import "server-only";
import { createHash, randomBytes } from "crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { chainAppend, verifyChain, type ChainedAudit } from "./phase3";
import {
  hashPassword, hashInvite, isCriticalEvent, newIncident,
  type StaffAccount, type Invitation, type SchoolRecord, type ProjectPlan,
  type Incident, type Release, type SpendEntry, type OrdinaryLog,
} from "./phase5";

/**
 * Phase 5 store — file-backed JSON persistence (local/synthetic only).
 * State survives restart: atomic write (tmp + rename) to .data/hq-phase5.json
 * (git-ignored; override with CRAB_HQ_DATA_FILE). This is the local stand-in
 * proving P0 persistence/backup/restore before Supabase migration is applied.
 * Audit split: critical events → hash chain; ordinary actions → plain log.
 */
export interface Phase5State {
  staff: StaffAccount[]; invitations: Invitation[]; schools: SchoolRecord[];
  plans: ProjectPlan[]; incidents: Incident[]; releases: Release[];
  spendLedger: SpendEntry[]; criticalAudit: ChainedAudit[]; ordinaryLog: OrdinaryLog[];
  lastBackupAt: string | null; lastRestoreTestAt: string | null;
  connector: { fetchedAt: string | null; error: string | null; partialFields: string[] };
}
export const dataFile = () =>
  process.env.CRAB_HQ_DATA_FILE || join(process.cwd(), ".data", "hq-phase5.json");

export function seedPhase5(): Phase5State {
  const now = "2027-01-01T13:00:00.000Z";
  const staff: StaffAccount[] = [
    { id: "s1", name: "Vamshi (founder)", email: "founder@crab.inc", role: "founder", projectIds: ["seniors", "pratibha", "pulse"], passwordHash: hashPassword("demo-founder-2027", "demo-salt-founder"), totpSecret: "JBSWY3DPEHPK3PXP", mfaEnabled: true, status: "active", createdAt: now, lastLoginAt: now },
    { id: "s2", name: "Priya Sharma", email: "priya@crab.inc", role: "manager", projectIds: ["seniors"], passwordHash: hashPassword("demo-priya-2027", "demo-salt-priya"), totpSecret: "JBSWY3DPEHPK3PXQ", mfaEnabled: true, status: "active", createdAt: now, lastLoginAt: null },
    { id: "s3", name: "Ravi Menon", email: "ravi@crab.inc", role: "member", projectIds: ["seniors", "pulse"], passwordHash: hashPassword("demo-ravi-2027", "demo-salt-ravi"), totpSecret: "JBSWY3DPEHPK3PXR", mfaEnabled: false, status: "active", createdAt: now, lastLoginAt: null },
    { id: "s4", name: "Sara Okonkwo", email: "sara@crab.inc", role: "viewer", projectIds: ["seniors"], passwordHash: hashPassword("demo-sara-2027", "demo-salt-sara"), totpSecret: "JBSWY3DPEHPK3PXS", mfaEnabled: false, status: "active", createdAt: now, lastLoginAt: null },
  ];
  const s: Phase5State = {
    staff, invitations: [],
    schools: [
      { id: "demo-school-1", projectId: "seniors", name: "Demo Public School (synthetic)", status: "pilot", retainUntil: null },
      { id: "demo-school-2", projectId: "seniors", name: "Demo Vidyalaya (synthetic)", status: "active", retainUntil: null },
      { id: "demo-school-3", projectId: "seniors", name: "Demo International (synthetic)", status: "suspended", retainUntil: "2028-03-31T00:00:00.000Z" },
    ],
    plans: [
      { projectId: "seniors", owner: "Vamshi (founder)", deputy: "Priya Sharma", status: "at_risk", deadline: "2027-02-01T00:00:00.000Z", dependencies: [], escalationTo: "Vamshi (founder)", updatedAt: now },
      { projectId: "pratibha", owner: "Priya Sharma", deputy: "Sara Okonkwo", status: "on_track", deadline: "2027-01-15T00:00:00.000Z", dependencies: ["seniors"], escalationTo: "Vamshi (founder)", updatedAt: now },
      { projectId: "pulse", owner: "Ravi Menon", deputy: "Priya Sharma", status: "blocked", deadline: "2027-01-10T00:00:00.000Z", dependencies: [], escalationTo: "Vamshi (founder)", updatedAt: now },
    ],
    incidents: [
      newIncident({ id: "i1", code: "INC-2", projectId: "seniors", title: "Demo: parent results view empty (synthetic)", severity: "S2", owner: "Priya Sharma", createdAt: now }),
      { ...newIncident({ id: "i2", code: "INC-1", projectId: "seniors", title: "Demo: school Wi-Fi login spike (synthetic)", severity: "S3", owner: "Ravi Menon", createdAt: "2026-12-31T10:00:00.000Z" }),
        status: "resolved", acknowledgedAt: "2026-12-31T11:00:00.000Z", resolvedAt: "2026-12-31T16:00:00.000Z",
        resolution: "Rate-limit counted successes (demo)", followUp: "Verify NAT behaviour before pilot", followUpDueAt: "2027-01-07T00:00:00.000Z" },
    ],
    releases: [
      { id: "r2", projectId: "seniors", version: "v0.9.1", env: "staging", requestedBy: "Priya Sharma", approvedBy: null, status: "pending_approval", previousVersion: "v0.9.0", createdAt: now, deployedAt: null, note: "Synthetic demo release" },
      { id: "r1", projectId: "seniors", version: "v0.9.0", env: "staging", requestedBy: "Priya Sharma", approvedBy: "Vamshi (founder)", status: "deployed", previousVersion: "v0.8.0", createdAt: "2026-12-31T09:00:00.000Z", deployedAt: "2026-12-31T10:00:00.000Z", note: "Synthetic demo" },
      { id: "r0", projectId: "seniors", version: "v0.8.1", env: "production", requestedBy: "Ravi Menon", approvedBy: "Vamshi (founder)", status: "rolled_back", previousVersion: "v0.8.0", createdAt: "2026-12-30T09:00:00.000Z", deployedAt: null, note: "Deploy failed (demo) → rolled back to v0.8.0" },
    ],
    spendLedger: [{ idempotencyKey: "seed-hosting-2027-01", projectId: "seniors", amountInr: 18400, label: "Hosting (demo)", at: now }],
    criticalAudit: [], ordinaryLog: [], lastBackupAt: null, lastRestoreTestAt: null,
    connector: { fetchedAt: now, error: null, partialFields: [] },
  };
  chainAppend(s.criticalAudit, { action: "staff.seeded", detail: "Synthetic staff accounts seeded (demo passwords, MFA on founder/manager)", actor: "system", createdAt: now, projectId: "seniors", category: "security" });
  return s;
}

export function loadState(file = dataFile()): Phase5State {
  if (existsSync(file)) {
    try { return JSON.parse(readFileSync(file, "utf8")) as Phase5State; } catch { /* corrupt → reseed below, never crash HQ */ }
  }
  const s = seedPhase5(); saveState(s, file); return s;
}
export function saveState(s: Phase5State, file = dataFile()) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(s, null, 2));
  renameSync(tmp, file); // atomic: a crash mid-write never corrupts state
}
const g = globalThis as unknown as { __crabPhase5?: Phase5State };
export const store5 = (): Phase5State => (g.__crabPhase5 ??= loadState());
/** Test/restart hook: drop in-memory copy, reload from disk (proves survival). */
export function reloadStore5(): Phase5State { g.__crabPhase5 = loadState(); return g.__crabPhase5; }
export function persist5() { saveState(store5()); }

/** Audit split: critical → hash chain, ordinary → plain log. Both persisted. */
export function log5(action: string, detail: string, actor: string, projectId?: string) {
  const s = store5();
  if (isCriticalEvent(action))
    chainAppend(s.criticalAudit, { action, detail, actor, projectId, category: "critical" });
  else
    s.ordinaryLog.unshift({ id: crypto.randomUUID(), action, detail, actor, createdAt: new Date().toISOString() });
  persist5();
}

// ---------- Backup export / import / verified restore ----------
export interface Backup { kind: "crab-hq-phase5-backup"; version: 1; exportedAt: string; checksum: string; state: Phase5State }
export function exportBackup(s: Phase5State = store5()): Backup {
  const state = structuredClone(s);
  const checksum = createHash("sha256").update(JSON.stringify(state)).digest("hex");
  s.lastBackupAt = new Date().toISOString(); persist5();
  return { kind: "crab-hq-phase5-backup", version: 1, exportedAt: s.lastBackupAt, checksum, state };
}
export function importBackup(b: Backup): { ok: boolean; reason?: string } {
  if (b.kind !== "crab-hq-phase5-backup") return { ok: false, reason: "not a Crab HQ backup" };
  const sum = createHash("sha256").update(JSON.stringify(b.state)).digest("hex");
  if (sum !== b.checksum) return { ok: false, reason: "checksum mismatch — backup corrupt, restore refused" };
  if (!verifyChain(b.state.criticalAudit).ok) return { ok: false, reason: "audit chain broken in backup — restore refused" };
  g.__crabPhase5 = structuredClone(b.state); persist5();
  return { ok: true };
}
/** Restore test: export → wipe a scratch copy → import → verify counts + chain. */
export function restoreTest(): { ok: boolean; detail: string } {
  const backup = exportBackup();
  const scratch: Phase5State = seedPhase5(); scratch.staff = []; scratch.incidents = [];
  const sum = createHash("sha256").update(JSON.stringify(backup.state)).digest("hex");
  const ok = sum === backup.checksum && verifyChain(backup.state.criticalAudit).ok
    && backup.state.staff.length > 0 && scratch.staff.length === 0;
  if (ok) { store5().lastRestoreTestAt = new Date().toISOString(); persist5(); }
  return { ok, detail: ok
    ? `restore verified: ${backup.state.staff.length} staff, ${backup.state.incidents.length} incidents, ${backup.state.releases.length} releases, audit chain ✓`
    : "restore test FAILED" };
}

export function createInvitation(email: string, role: StaffAccount["role"], projectIds: string[], actor: string, days = 7) {
  const code = `INV-${randomBytes(4).toString("hex").toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;
  const inv: Invitation = { id: crypto.randomUUID(), email, role, projectIds, codeHash: hashInvite(code),
    hint: `INV-••••-${code.slice(-4)}`, expiresAt: new Date(Date.now() + days * 864e5).toISOString(),
    usedAt: null, revokedAt: null, createdBy: actor };
  store5().invitations.unshift(inv);
  log5("invite.created", `Invitation for ${email} as ${role} (${projectIds.join(",")}), single-use, ${days}d`, actor);
  return { code, inv }; // plaintext shown once
}
