import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { getShellContext } from "@/lib/server/shell-context";
import { HQ_PROJECTS } from "@/lib/hq/phase1";
import { store4 } from "@/lib/hq/phase4-store";
import { activeMembers, canAdminister, projectRole } from "@/lib/hq/phase4";
import { createTeamAction, addMemberAction, removeMemberAction, moveMemberAction, setRoleAction } from "../channels/actions";

export const metadata = { title: "Teams & Sub-teams — Crab Designer Platform" };
export const dynamic = "force-dynamic";
const card = "p-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3";
const sub = "text-[12px] text-[var(--text-secondary)]";
const input = "h-9 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)]";
const btn = "h-9 px-3 rounded-[var(--radius-sm)] bg-[var(--brand)] text-[var(--text-inverse)] text-[12px] font-medium";
const small = "px-2 h-7 rounded border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]";
const badge = "px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[11px] text-[var(--text-secondary)]";
const ROLES = ["manager", "lead", "member", "viewer"];

/** Phase 4: teams/sub-teams with manager-only add/remove/swap (synthetic demo). */
export default async function TeamsPage({ searchParams }: { searchParams?: Promise<Record<string, string>> }) {
  const sp = searchParams ? await searchParams : {};
  const { currentUser, ventures } = await getShellContext();
  const s = store4();
  const as = s.people.some((p) => p.id === sp.as) ? sp.as : "vamshi";
  const back = `/teams?as=${as}`;
  const hidden = (<><input type="hidden" name="as" value={as} /><input type="hidden" name="back" value={back} /></>);
  const removed = s.members.filter((m) => m.removedAt).slice(-6).reverse();

  return (
    <AppShell currentUser={currentUser} ventures={ventures} projects={[]}>
      <Header title="Teams & Sub-teams" subtitle="Phase 4 · manager control: add, remove, swap teams · synthetic demo, local only" />
      <div className="flex-1 overflow-y-auto"><div className="max-w-7xl mx-auto p-4 lg:p-8 space-y-4">
        {sp.error && <div className="p-3 rounded border border-red-500/40 bg-red-500/10 text-[12px] text-red-300">⛔ {sp.error} — denial recorded in <Link className="underline" href="/log">universal log</Link></div>}
        {sp.msg && <div className="p-3 rounded border border-emerald-500/40 bg-emerald-500/10 text-[12px] text-emerald-300">✓ Done — recorded in the universal log.</div>}
        <div className="flex flex-wrap gap-2 items-center">
          <span className={sub}>Viewing as (demo persona):</span>
          {s.people.map((p) => <Link key={p.id} href={`/teams?as=${p.id}`} className={`${small} inline-flex items-center ${p.id === as ? "bg-[var(--bg-active)] text-[var(--text-primary)]" : ""}`}>{p.name.split(" ")[0]}</Link>)}
          <Link href={`/channels?as=${as}`} className={`${small} inline-flex items-center ml-auto`}>Channels →</Link>
          <Link href="/log" className={`${small} inline-flex items-center`}>Universal log →</Link>
        </div>

        {HQ_PROJECTS.map((proj) => {
          const manager = canAdminister(s.members, as, proj.id);
          const teams = s.teams.filter((t) => t.projectId === proj.id && !t.archivedAt);
          return (
            <section key={proj.id} className={card}>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">{proj.name}</h3>
                <span className={badge}>your role: {projectRole(s.members, as, proj.id) ?? "none"}</span>
                {manager ? <span className={badge}>manager controls on</span> : <span className={badge}>read-only — manager only can change teams</span>}
              </div>
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                {teams.map((team) => (
                  <div key={team.id} className="p-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] space-y-2 min-w-0">
                    <div><b className="text-[13px] text-[var(--text-primary)]">{team.name}</b> <span className={badge}>sub-team</span>
                      <div className={sub}>{team.purpose}</div></div>
                    {activeMembers(s.members).filter((m) => m.teamId === team.id).map((m) => {
                      const person = s.people.find((p) => p.id === m.personId);
                      return (
                        <div key={m.id} className="text-[12px] space-y-1 border-t border-[var(--border-subtle)] pt-2">
                          <div className="flex items-center gap-2"><span className="text-[var(--text-primary)] font-medium">{person?.name}</span><span className={badge}>{m.role}</span></div>
                          {manager && m.personId !== as && (
                            <div className="flex flex-wrap gap-1.5">
                              <form action={setRoleAction} className="flex gap-1">{hidden}<input type="hidden" name="memberId" value={m.id} />
                                <select name="role" defaultValue={m.role} className={`${input} h-7`}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select>
                                <button className={small}>Set role</button></form>
                              <form action={moveMemberAction} className="flex gap-1">{hidden}<input type="hidden" name="memberId" value={m.id} />
                                <select name="targetTeamId" className={`${input} h-7 max-w-[170px]`}>
                                  {s.teams.filter((t) => t.id !== team.id && !t.archivedAt).map((t) => <option key={t.id} value={t.id}>→ {t.name} ({t.projectId})</option>)}
                                </select>
                                <button className={small}>Swap / move</button></form>
                              <form action={removeMemberAction}>{hidden}<input type="hidden" name="memberId" value={m.id} />
                                <button className={`${small} text-red-300 border-red-500/40`}>Remove</button></form>
                            </div>)}
                        </div>);
                    })}
                    {manager && (
                      <form action={addMemberAction} className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
                        {hidden}<input type="hidden" name="teamId" value={team.id} />
                        <select name="personId" className={`${input} h-8`}>{s.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
                        <select name="role" className={`${input} h-8`}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select>
                        <button className={small}>Add member</button>
                      </form>)}
                  </div>))}
              </div>
              {manager && (
                <form action={createTeamAction} className="flex flex-wrap gap-2 pt-1">
                  {hidden}<input type="hidden" name="projectId" value={proj.id} />
                  <input name="name" placeholder={`New sub-team in ${proj.name}`} required className={`${input} flex-1 min-w-[180px]`} />
                  <input name="purpose" placeholder="Purpose" className={`${input} flex-1 min-w-[140px]`} />
                  <button className={btn}>Create sub-team</button>
                </form>)}
            </section>);
        })}

        <section className={card}>
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Recently removed / moved (history preserved)</h3>
          {removed.length === 0 && <p className={sub}>Nobody removed yet. Removal revokes project + channel + scoped access immediately; the record and log entry stay.</p>}
          {removed.map((m) => (
            <div key={m.id} className="text-[12px] text-[var(--text-secondary)]">
              {s.people.find((p) => p.id === m.personId)?.name} — was {m.role} in {s.teams.find((t) => t.id === m.teamId)?.name ?? m.teamId} ({m.projectId}),
              removed {m.removedAt?.slice(0, 16).replace("T", " ")} by {m.removedBy}
            </div>))}
        </section>
      </div></div>
    </AppShell>
  );
}
