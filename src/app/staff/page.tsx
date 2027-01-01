import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { getShellContext } from "@/lib/server/shell-context";
import { store5 } from "@/lib/hq/phase5-store";
import { RBAC, visibleSchools } from "@/lib/hq/phase5";
import { verifyChain } from "@/lib/hq/phase3";
import { inviteAction, loginTestAction, offboardAction, backupAction } from "../incidents/actions";

export const metadata = { title: "Staff, Access & Backup — Crab Designer Platform" };
export const dynamic = "force-dynamic";
const card = "p-5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3";
const h = "text-[14px] font-semibold text-[var(--text-primary)]";
const sub = "text-[12px] text-[var(--text-secondary)]";
const input = "h-9 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)]";
const btn = "h-9 px-3 rounded-[var(--radius-sm)] bg-[var(--brand)] text-[var(--text-inverse)] text-[12px] font-medium";
const small = "px-2 h-8 inline-flex items-center rounded border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]";
const badge = "px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[11px] text-[var(--text-secondary)]";

/** Phase 5 P0: individual staff + MFA + RBAC, invitations, isolation, backup/restore. */
export default async function StaffPage({ searchParams }: { searchParams?: Promise<Record<string, string>> }) {
  const sp = searchParams ? await searchParams : {};
  const { currentUser, ventures } = await getShellContext();
  const s = store5();
  const chain = verifyChain(s.criticalAudit);
  return (
    <AppShell currentUser={currentUser} ventures={ventures} projects={[]}>
      <Header title="Staff, Access & Backup" subtitle="Phase 5 P0 · individual accounts, MFA, RBAC, persistence · synthetic demo, local only" />
      <div className="flex-1 overflow-y-auto"><div className="max-w-7xl mx-auto p-5 lg:p-8 space-y-6">
        {sp.msg === "invite" && <div className={`${card} text-[12px]`}>✓ Invitation created (shown once, single-use): <b className="text-[var(--text-primary)]">{sp.code}</b></div>}
        {sp.msg?.startsWith("backup") && <div className={`${card} text-[12px]`}>{sp.msg === "backup-ok" ? "✓" : "⛔"} {sp.detail}</div>}
        {sp.msg === "done" && <div className={`${card} text-[12px]`}>✓ Done — login/password+MFA verified or action completed.</div>}
        {sp.error && <div className={`${card} text-[12px]`}>⛔ {sp.error}</div>}

        <div className={`${card} text-[12px] text-[var(--text-secondary)]`}>
          <b className="text-[var(--text-primary)]">Access codes are invitations, not credentials.</b> Each staff member has an individual
          account (scrypt-hashed password), TOTP MFA, role permissions and project scope. State persists on disk across restarts
          (.data/hq-phase5.json, git-ignored) until the Supabase migration is applied. Critical events only go to the hash chain
          ({chain.ok ? `✓ verified, ${s.criticalAudit.length} entries` : "⛔ broken"}); ordinary actions go to a plain log ({s.ordinaryLog.length}).
        </div>

        <section className={card}>
          <h3 className={h}>Staff accounts</h3>
          {s.staff.map((a) => (
            <div key={a.id} className="p-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] text-[12px] space-y-1">
              <b className="text-[var(--text-primary)]">{a.name}</b> <span className={badge}>{a.role}</span> <span className={badge}>{a.status}</span>
              <span className={badge}>MFA {a.mfaEnabled ? "on" : "off"}</span>
              <div className={sub}>{a.email} · projects: {a.projectIds.join(", ") || "none"} · sees {visibleSchools(a, s.schools).length}/{s.schools.length} schools (isolation)</div>
              <div className={sub}>Permissions: {RBAC[a.role].join(", ")}</div>
              {a.role !== "founder" && a.status === "active" && (
                <form action={offboardAction}><input type="hidden" name="id" value={a.id} />
                  <button className={small}>Offboard (revoke + reassign open work)</button></form>)}
            </div>))}
          <p className={sub}>Demo logins (synthetic): founder@crab.inc / demo-founder-2027 + TOTP secret JBSWY3DPEHPK3PXP · priya@crab.inc / demo-priya-2027 (MFA on) · ravi/sara demo passwords in summary.</p>
          <form action={loginTestAction} className="flex flex-wrap gap-2">
            <input name="email" placeholder="email" className={input} />
            <input name="password" type="password" placeholder="password" className={input} />
            <input name="totp" placeholder="6-digit MFA" className={input} />
            <button className={btn}>Test login</button>
          </form>
        </section>

        <div className="grid lg:grid-cols-2 gap-6 items-start">
          <section className={card}>
            <h3 className={h}>Invite staff (single-use, 7-day expiry)</h3>
            <form action={inviteAction} className="flex flex-wrap gap-2">
              <input name="email" required placeholder="new@crab.inc" className={input} />
              <select name="role" className={input}><option>member</option><option>manager</option><option>viewer</option><option>admin</option></select>
              <select name="projectId" className={input}><option>seniors</option><option>pratibha</option><option>pulse</option></select>
              <button className={btn}>Create invitation</button>
            </form>
            {s.invitations.map((i) => (
              <div key={i.id} className={sub}>{i.hint} · {i.email} · {i.role} · {i.projectIds.join(",")} · expires {i.expiresAt.slice(0, 10)} · {i.usedAt ? "used" : i.revokedAt ? "revoked" : "pending"}</div>))}
          </section>

          <section className={card}>
            <h3 className={h}>Backup & verified restore</h3>
            <p className={sub}>Last backup: {s.lastBackupAt?.slice(0, 16).replace("T", " ") ?? "never"} · last restore test: {s.lastRestoreTestAt?.slice(0, 16).replace("T", " ") ?? "never"}</p>
            <p className={sub}>Export carries a SHA-256 checksum; import refuses corrupt backups or a broken audit chain. Restore test exports, verifies checksum + chain + counts before marking verified.</p>
            <form action={backupAction}><button className={btn}>Run backup + restore test</button></form>
            <h3 className={`${h} pt-2`}>Schools (isolation + retention)</h3>
            {s.schools.map((x) => (
              <div key={x.id} className={sub}>{x.name} · <span className={badge}>{x.status}</span>
                {x.retainUntil ? ` records retained read-only until ${x.retainUntil.slice(0, 10)}` : ""}</div>))}
          </section>
        </div>

        <section className={card}>
          <h3 className={h}>Critical audit (hash-chained) — security/financial/release events only</h3>
          {s.criticalAudit.slice(-12).reverse().map((e) => (
            <div key={e.seq} className={sub}>#{e.seq} {e.action} — {e.detail} <span className={badge}>{e.actor}</span></div>))}
          <h3 className={`${h} pt-2`}>Ordinary log (not chained)</h3>
          {s.ordinaryLog.slice(0, 8).map((e) => (
            <div key={e.id} className={sub}>{e.action} — {e.detail}</div>))}
          {s.ordinaryLog.length === 0 && <p className={sub}>No ordinary actions yet — channel messages etc. land here, not in the chain.</p>}
        </section>
      </div></div>
    </AppShell>
  );
}
