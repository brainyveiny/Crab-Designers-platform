import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { getShellContext } from "@/lib/server/shell-context";
import { store } from "@/lib/hq/store";
import { TicketRow } from "@/components/hq/hq-client";
import { getSeniorsSnapshot } from "@/lib/hq/seniors-service";
import { isOpenTicket, openTicketsBySchool } from "@/lib/hq/phase1";
import { searchSortSchools } from "@/lib/hq/seniors-connector";
import { seniorsAttention, seniorsHealth } from "@/lib/hq/seniors-room";

export const metadata = { title: "Seniors room — Crab House" };
export const dynamic = "force-dynamic";
const fmt = (n: number) => n.toLocaleString("en-IN");
const card = "p-5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]";

/** Seniors = one room in the Crab house. Necessary only. */
export default async function SeniorsPage({ searchParams }: { searchParams?: Promise<Record<string, string>> }) {
  const sp = searchParams ? await searchParams : {};
  const { currentUser, ventures } = await getShellContext();
  const s = store();
  const tickets = s.tickets.filter(t => t.projectId === "seniors");
  const open = tickets.filter(isOpenTicket);
  const connector = await getSeniorsSnapshot({ orgRole: currentUser.role });
  const snap = connector.ok ? connector.snapshot : undefined;
  const health = seniorsHealth(connector.ok ? connector : { ok: false });
  const attention = seniorsAttention(tickets, snap);
  const team = s.members.filter(m => m.projectId === "seniors");

  return (
    <AppShell currentUser={currentUser} ventures={ventures} projects={[]}>
      <Header title="Seniors" subtitle="One room in the Crab house · schools, tickets, admissions, team" />
      <div className="flex-1 overflow-y-auto"><div className="max-w-5xl mx-auto p-5 lg:p-8 space-y-6">

        <section className={card}>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Today — needs attention</h2>
            <span className="ml-auto text-[12px] text-[var(--text-secondary)]"><b className="text-[var(--text-primary)]">{health.label}</b> · {health.detail}</span>
          </div>
          {attention.length ? (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-4">
              {attention.map(a => (
                <Link key={a.label} href={a.href} className="p-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-hover)]/40 hover:bg-[var(--bg-hover)]">
                  <div className="text-[22px] font-semibold text-[var(--text-primary)]">{a.count}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{a.urgent ? "● " : ""}{a.label}</div>
                </Link>
              ))}
            </div>
          ) : <p className="text-[13px] text-[var(--text-secondary)] mt-3">Nothing needs attention right now.</p>}
          {snap && (
            <p className="text-[12px] text-[var(--text-secondary)] mt-4">
              {fmt(snap.totals.schools)} schools · {fmt(snap.totals.students)} students · {fmt(snap.totals.teachers)} teachers · {fmt(snap.totals.parents)} parents
              {snap.source === "demo" ? " · demo numbers" : ""}
            </p>
          )}
          {!connector.ok && <p className="text-[12px] text-[var(--text-secondary)] mt-3">{connector.message}</p>}
        </section>

        {snap && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Schools</h3>
              <form method="get" action="/seniors" className="ml-auto flex gap-2">
                <input name="q" defaultValue={sp.q ?? ""} placeholder="Search school or city" className="h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)]" />
                <button className="h-8 px-3 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-secondary)]">Search</button>
              </form>
            </div>
            <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
              {searchSortSchools(snap.schools, { q: sp.q ?? "", sort: "students", openTicketsBySchool: openTicketsBySchool(tickets) }).map(sc => (
                <Link key={sc.id} href={`/seniors/${sc.id}`} className="p-3.5 bg-[var(--bg-surface)] flex flex-wrap items-center gap-3 text-[12px] hover:bg-[var(--bg-hover)]">
                  <span className="flex-1 min-w-[180px]">
                    <span className="block text-[13px] font-medium text-[var(--text-primary)]">{sc.name}</span>
                    <span className="text-[var(--text-tertiary)]">{sc.city} · {sc.status} · roster locked, counts only</span>
                  </span>
                  <span className="text-[var(--text-secondary)]">{fmt(sc.students)} students · {fmt(sc.teachers)} teachers · {fmt(sc.parentsLinked)} parents · {fmt(sc.admins)} admins</span>
                  <span className="text-[var(--text-secondary)]">{openTicketsBySchool(tickets).get(sc.id) ?? 0} open tickets</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Tickets & complaints — open</h3>
            <Link href="/tickets?project=seniors" className="ml-auto text-[12px] text-[var(--text-secondary)] underline">All tickets</Link>
          </div>
          <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
            {open.length ? open.map(t => <TicketRow key={t.id} t={t} />) : <div className="p-3.5 bg-[var(--bg-surface)] text-[12px] text-[var(--text-tertiary)]">No open tickets.</div>}
          </div>
        </section>

        {snap && (
          <section id="admissions" className="grid md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Admissions & new joins</h3>
              <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
                {snap.admissions.length ? snap.admissions.map(a => (
                  <div key={a.id} className="p-3 bg-[var(--bg-surface)] text-[12px] flex gap-2">
                    <span className="flex-1"><b className="text-[var(--text-primary)]">{a.label}</b><span className="block text-[var(--text-tertiary)]">{a.schoolName}</span></span>
                    <span className="capitalize text-[var(--text-secondary)]">{a.status}</span>
                  </div>
                )) : <div className="p-3 bg-[var(--bg-surface)] text-[12px] text-[var(--text-tertiary)]">None pending.</div>}
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Pilot requests</h3>
              <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
                {snap.pilotRequests.length ? snap.pilotRequests.map(p => (
                  <div key={p.id} className="p-3 bg-[var(--bg-surface)] text-[12px] flex gap-2">
                    <span className="flex-1"><b className="text-[var(--text-primary)]">{p.schoolName}</b><span className="block text-[var(--text-tertiary)]">{p.city} · {p.contactRole}</span></span>
                    <span className="capitalize text-[var(--text-secondary)]">{p.status.replace(/_/g, " ")}</span>
                  </div>
                )) : <div className="p-3 bg-[var(--bg-surface)] text-[12px] text-[var(--text-tertiary)]">No pilot requests.</div>}
              </div>
            </div>
          </section>
        )}

        <section className="grid md:grid-cols-2 gap-6">
          <div className={card}>
            <div className="flex items-center gap-3">
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Team in this room</h3>
              <Link href="/teams" className="ml-auto text-[12px] text-[var(--text-secondary)] underline">Manage teams</Link>
            </div>
            {team.length ? team.map(m => (
              <p key={m.id} className="text-[12px] text-[var(--text-secondary)] mt-2"><b className="text-[var(--text-primary)]">{m.userName}</b> · {m.role}</p>
            )) : <p className="text-[12px] text-[var(--text-tertiary)] mt-2">No team assigned yet.</p>}
          </div>
          <div className={card}>
            <div className="flex items-center gap-3">
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Recent log</h3>
              <Link href="/log" className="ml-auto text-[12px] text-[var(--text-secondary)] underline">Full log</Link>
            </div>
            {s.audit.slice(0, 5).map(a => (
              <p key={a.id} className="text-[12px] text-[var(--text-secondary)] mt-2"><code className="text-[var(--text-tertiary)]">{a.action}</code> {a.detail}</p>
            ))}
            {s.audit.length === 0 && <p className="text-[12px] text-[var(--text-tertiary)] mt-2">Nothing logged yet.</p>}
          </div>
        </section>

      </div></div>
    </AppShell>
  );
}
