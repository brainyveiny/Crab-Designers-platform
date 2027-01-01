import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { getShellContext } from "@/lib/server/shell-context";
import { HQ_PROJECTS } from "@/lib/hq/phase1";
import { universalLog } from "@/lib/hq/universal-log";
import { store4 } from "@/lib/hq/phase4-store";
import { store3 } from "@/lib/hq/phase3-store";
import { verifyChain } from "@/lib/hq/phase3";
import { filterLog, LOG_CATEGORIES, categoryOf } from "@/lib/hq/phase4";
import { kpiSnapshotAction } from "../channels/actions";

export const metadata = { title: "Universal Log — Crab Designer Platform" };
export const dynamic = "force-dynamic";
const card = "p-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]";
const sub = "text-[12px] text-[var(--text-secondary)]";
const input = "h-9 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)]";
const btn = "h-9 px-3 rounded-[var(--radius-sm)] bg-[var(--brand)] text-[var(--text-inverse)] text-[12px] font-medium";
const small = "px-2 h-8 inline-flex items-center rounded border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]";
const badge = "px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[11px] text-[var(--text-secondary)]";

/** Phase 4: manager view of the one hash-chained universal activity log. */
export default async function LogPage({ searchParams }: { searchParams?: Promise<Record<string, string>> }) {
  const sp = searchParams ? await searchParams : {};
  const { currentUser, ventures } = await getShellContext();
  store4(); store3(); // seed demo events into the universal chain
  const chain = universalLog();
  const rows = filterLog(chain, {
    projectId: sp.project, person: sp.person, category: sp.category, q: sp.q,
    from: sp.from ? `${sp.from}T00:00:00.000Z` : undefined,
    to: sp.to ? `${sp.to}T23:59:59.999Z` : undefined,
  }).slice().reverse();
  const verify = verifyChain(chain);
  const actors = [...new Set(chain.map((e) => e.actor))].sort();
  const exportQs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "msg")).toString();

  return (
    <AppShell currentUser={currentUser} ventures={ventures} projects={[]}>
      <Header title="Universal Log" subtitle="Phase 4 · everything that moves, recorded · append-only hash chain · synthetic demo" />
      <div className="flex-1 overflow-y-auto"><div className="max-w-7xl mx-auto p-4 lg:p-8 space-y-4">
        <div className="p-4 rounded-[var(--radius-md)] border border-amber-500/40 bg-amber-500/10 text-[12px] text-[var(--text-secondary)]">
          <b className="text-[var(--text-primary)]">One log for everything.</b> Tickets, access codes, break-glass, standards, spend, KPIs, privacy,
          team changes and channel messages all append here — including denied attempts. Chain{" "}
          {verify.ok ? <b className="text-emerald-400">✓ verified ({chain.length} entries, tamper-evident)</b> : <b className="text-red-400">⛔ broken at #{verify.brokenAt}</b>}.
          Nothing is edited or deleted; corrections are new entries.
        </div>
        {sp.msg && <div className="p-3 rounded border border-emerald-500/40 bg-emerald-500/10 text-[12px] text-emerald-300">✓ KPI snapshot computed and recorded below.</div>}

        <form method="get" className={`${card} flex flex-wrap gap-2 items-end`}>
          <label className="space-y-1"><span className={sub}>Project</span><br />
            <select name="project" defaultValue={sp.project ?? "all"} className={input}>
              <option value="all">All projects</option>{HQ_PROJECTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select></label>
          <label className="space-y-1"><span className={sub}>Person</span><br />
            <select name="person" defaultValue={sp.person ?? "all"} className={input}>
              <option value="all">Everyone</option>{actors.map((a) => <option key={a} value={a}>{a}</option>)}
            </select></label>
          <label className="space-y-1"><span className={sub}>Type</span><br />
            <select name="category" defaultValue={sp.category ?? "all"} className={input}>
              <option value="all">All types</option>{LOG_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace("_", " ")}</option>)}
            </select></label>
          <label className="space-y-1"><span className={sub}>From</span><br /><input type="date" name="from" defaultValue={sp.from ?? ""} className={input} /></label>
          <label className="space-y-1"><span className={sub}>To</span><br /><input type="date" name="to" defaultValue={sp.to ?? ""} className={input} /></label>
          <input name="q" defaultValue={sp.q ?? ""} placeholder="Search log…" className={`${input} flex-1 min-w-[160px]`} />
          <button className={btn}>Filter</button>
          <Link href="/log" className={small}>Reset</Link>
          <span className="flex gap-2 ml-auto">
            <a href={`/api/hq/log-export?format=csv&${exportQs}`} className={small}>⬇ Export CSV</a>
            <a href={`/api/hq/log-export?format=json&${exportQs}`} className={small}>⬇ Export JSON</a>
          </span>
        </form>

        <form action={kpiSnapshotAction}>
          <input type="hidden" name="as" value="vamshi" /><input type="hidden" name="back" value="/log?category=kpi" />
          <button className={small}>Compute + record KPI snapshot (demo inputs)</button>
        </form>

        <section className={`${card} space-y-2`}>
          <div className={sub}>{rows.length} of {chain.length} entries shown, newest first.</div>
          {rows.length === 0 && <p className={sub}>No entries match this filter.</p>}
          {rows.map((e) => (
            <div key={e.seq} className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[12px] border-b border-[var(--border-subtle)] pb-2">
              <code className="text-[var(--text-tertiary)]">#{e.seq} {e.hash.slice(0, 8)}…</code>
              <span className={badge}>{(e.category ?? categoryOf(e.action)).replace("_", " ")}</span>
              {e.projectId && <span className={badge}>{e.projectId}</span>}
              <b className="text-[var(--text-primary)]">{e.action}</b>
              <span className="text-[var(--text-secondary)] flex-1 min-w-[200px]">{e.detail}</span>
              <span className="text-[var(--text-tertiary)]">{e.actor} · {e.createdAt.slice(0, 16).replace("T", " ")}</span>
            </div>))}
        </section>
      </div></div>
    </AppShell>
  );
}
