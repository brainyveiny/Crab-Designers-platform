import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { getShellContext } from "@/lib/server/shell-context";
import { filterTickets, HQ_PROJECTS } from "@/lib/hq/phase1";
import { store } from "@/lib/hq/store";
import { TicketRow, NewTicket } from "@/components/hq/hq-client";

export const metadata = { title: "Tickets Inbox — Crab Designer Platform" };
export const dynamic = "force-dynamic";
const chip = (active: boolean) => `px-2.5 h-7 inline-flex items-center rounded-full border text-[12px] ${active ? "bg-[var(--bg-active)] text-[var(--text-primary)] border-[var(--border-default)]" : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"}`;

export default async function TicketsPage({ searchParams }: { searchParams?: Promise<Record<string, string>> }) {
  const sp = searchParams ? await searchParams : {};
  const { currentUser, ventures } = await getShellContext();
  const all = store().tickets;
  const tickets = filterTickets(all, { projectId: sp.project, type: sp.type, status: sp.status, q: sp.q, schoolId: sp.school });
  const schools = [...new Map(all.filter((t) => t.schoolId).map((t) => [t.schoolId!, t.schoolName ?? t.schoolId!])).entries()];
  const href = (patch: Record<string, string | undefined>) => {
    const m = { ...sp, ...patch };
    const qs = new URLSearchParams(Object.entries(m).filter(([, v]) => v) as [string, string][]).toString();
    return `/tickets${qs ? `?${qs}` : ""}`;
  };
  const open = all.filter((t) => t.status === "open" || t.status === "in_progress").length;
  return (
    <AppShell currentUser={currentUser} ventures={ventures} projects={[]}>
      <Header title="Tickets Inbox" subtitle={`${open} open/in-progress across all Crab projects · synthetic demo data`} />
      <div className="flex-1 overflow-y-auto"><div className="max-w-7xl mx-auto p-5 lg:p-8 space-y-5">
        <div className="flex flex-wrap gap-2">
          <Link className={chip(!sp.project)} href="/tickets">All projects</Link>
          {HQ_PROJECTS.map((p) => <Link key={p.id} className={chip(sp.project === p.id)} href={`/tickets?project=${p.id}`}>{p.name}</Link>)}
          <span className="w-px bg-[var(--border-subtle)] mx-1" />
          {["ticket", "question", "complaint", "upgrade"].map((t) => <Link key={t} className={chip(sp.type === t)} href={href({ type: sp.type === t ? undefined : t })}>{t}s</Link>)}
          {["open", "in_progress", "waiting", "resolved"].map((t) => <Link key={t} className={chip(sp.status === t)} href={href({ status: sp.status === t ? undefined : t })}>{t.replace("_", " ")}</Link>)}
          <span className="w-px bg-[var(--border-subtle)] mx-1" />
          <Link className={chip(!sp.school)} href={href({ school: undefined })}>All schools</Link>
          {schools.map(([id, name]) => <Link key={id} className={chip(sp.school === id)} href={href({ project: "seniors", school: sp.school === id ? undefined : id })}>{name.replace(" (synthetic)", "")}</Link>)}
        </div>
        <NewTicket />
        <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
          {tickets.length ? tickets.map((t) => <TicketRow key={t.id} t={t} />) : <div className="p-8 text-center text-[13px] text-[var(--text-tertiary)] bg-[var(--bg-surface)]">No tickets match this filter.</div>}
        </div>
        <p className="text-[12px] text-[var(--text-tertiary)]">Click a ticket to assign, change status and comment. Seniors tickets are linked to the school that raised them — filter by school above, or open a school in Seniors HQ.</p>
      </div></div>
    </AppShell>
  );
}
