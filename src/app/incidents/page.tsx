import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { getShellContext } from "@/lib/server/shell-context";
import { store5 } from "@/lib/hq/phase5-store";
import { planHealth, incidentEscalation, freshness, currentVersion, NON_VANITY_KPIS, CHANNELS_NOTE } from "@/lib/hq/phase5";
import { createIncidentAction, ackIncidentAction, resolveIncidentAction, createReleaseAction, approveReleaseAction, deployReleaseAction, simulateStaleAction } from "./actions";

export const metadata = { title: "Incidents & Releases — Crab Designer Platform" };
export const dynamic = "force-dynamic";
const card = "p-5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3";
const h = "text-[14px] font-semibold text-[var(--text-primary)]";
const sub = "text-[12px] text-[var(--text-secondary)]";
const input = "h-9 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)]";
const btn = "h-9 px-3 rounded-[var(--radius-sm)] bg-[var(--brand)] text-[var(--text-inverse)] text-[12px] font-medium";
const small = "px-2 h-8 inline-flex items-center rounded border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]";
const badge = "px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[11px] text-[var(--text-secondary)]";

/** Phase 5 P1: ownership, incidents, releases/rollback, stale-data honesty (synthetic, local). */
export default async function IncidentsPage({ searchParams }: { searchParams?: Promise<Record<string, string>> }) {
  const sp = searchParams ? await searchParams : {};
  const { currentUser, ventures } = await getShellContext();
  const s = store5();
  const fresh = freshness(s.connector);
  return (
    <AppShell currentUser={currentUser} ventures={ventures} projects={[]}>
      <Header title="Incidents & Releases" subtitle="Phase 5 · ChatGPT review P0/P1 · synthetic demo, local only, persisted to disk" />
      <div className="flex-1 overflow-y-auto"><div className="max-w-7xl mx-auto p-5 lg:p-8 space-y-6">
        {sp.msg && <div className={`${card} text-[12px]`}>✓ Done.</div>}
        {sp.error && <div className={`${card} text-[12px]`}>⛔ {sp.error}</div>}
        <div className={`${card} text-[12px] text-[var(--text-secondary)]`}>
          <b className="text-[var(--text-primary)]">Read-only Seniors first.</b> HQ never writes to Seniors yet. {CHANNELS_NOTE}
          <div className="mt-2"><span className={badge}>{fresh.state}</span> {fresh.label} — stale/partial is labelled, never shown as zero.</div>
          <form action={simulateStaleAction} className="flex flex-wrap gap-2 mt-3">
            {["fresh", "stale", "partial", "down"].map((m) => (
              <button key={m} name="mode" value={m} className={small}>Simulate {m}</button>))}
          </form>
          <div className="mt-3">{sub && <span>Non-vanity KPIs: {NON_VANITY_KPIS.join(" · ")}</span>}</div>
        </div>

        <section className={card}>
          <h3 className={h}>Project ownership — owner, deadline, dependencies, escalation</h3>
          <div className="grid md:grid-cols-3 gap-3">
            {s.plans.map((p) => { const ph = planHealth(p, s.plans); return (
              <div key={p.projectId} className="p-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] text-[12px] space-y-1">
                <b className="text-[var(--text-primary)] capitalize">{p.projectId}</b> <span className={badge}>{p.status.replace("_", " ")}</span>
                {ph.escalate && <span className={badge}>⬆ escalate → {ph.escalateTo}</span>}
                <div className={sub}>Owner {p.owner} · deputy {p.deputy}</div>
                <div className={sub}>Deadline {p.deadline.slice(0, 10)}{ph.overdue ? " — OVERDUE" : ""}</div>
                <div className={sub}>Dependencies: {p.dependencies.join(", ") || "none"}{ph.blockedBy.length ? ` (waiting: ${ph.blockedBy.join(", ")})` : ""}</div>
              </div>); })}
          </div>
        </section>

        <section className={card}>
          <h3 className={h}>Incidents — severity, owner, ack/resolve deadlines, follow-up</h3>
          <form action={createIncidentAction} className="flex flex-wrap gap-2">
            <input name="title" required placeholder="Incident title" className={`${input} flex-1 min-w-52`} />
            <select name="severity" className={input}><option>S1</option><option>S2</option><option selected>S3</option><option>S4</option></select>
            <input name="owner" placeholder="Owner" defaultValue="Priya Sharma" className={input} />
            <button className={btn}>Open incident</button>
          </form>
          {s.incidents.map((i) => { const esc = incidentEscalation(i); return (
            <div key={i.id} className="p-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] text-[12px] space-y-1.5">
              <b className="text-[var(--text-primary)]">{i.code} · {i.title}</b> <span className={badge}>{i.severity}</span> <span className={badge}>{i.status}</span>
              {esc.escalateTo && <span className={badge}>⬆ escalate → {esc.escalateTo}{esc.outOfHours ? " (out of hours)" : ""}</span>}
              <div className={sub}>Owner {i.owner} · ack due {i.ackDueAt.slice(0, 16).replace("T", " ")} UTC · resolve due {i.resolveDueAt.slice(0, 16).replace("T", " ")} UTC</div>
              {i.resolution && <div className={sub}>Resolution: {i.resolution} · Follow-up: {i.followUp ?? "—"} (due {i.followUpDueAt?.slice(0, 10) ?? "—"})</div>}
              {!["resolved", "closed"].includes(i.status) && (
                <div className="flex flex-wrap gap-2">
                  {i.status === "open" && <form action={ackIncidentAction}><input type="hidden" name="id" value={i.id} /><button className={small}>Acknowledge</button></form>}
                  <form action={resolveIncidentAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={i.id} />
                    <input name="resolution" placeholder="Resolution" className={input} />
                    <input name="followUp" placeholder="Follow-up (S1/S2 required)" className={input} />
                    <button className={small}>Resolve</button>
                  </form>
                </div>)}
            </div>); })}
        </section>

        <section className={card}>
          <h3 className={h}>Releases — environment, version, approval, rollback, history</h3>
          <p className={sub}>Current staging: <b className="text-[var(--text-primary)]">{currentVersion(s.releases, "seniors", "staging") ?? "none"}</b> · production: <b className="text-[var(--text-primary)]">{currentVersion(s.releases, "seniors", "production") ?? "none"}</b>. Requester cannot approve own release.</p>
          <form action={createReleaseAction} className="flex flex-wrap gap-2">
            <input name="version" placeholder="v0.9.2" className={input} />
            <select name="env" className={input}><option>staging</option><option>production</option></select>
            <input name="requestedBy" defaultValue="Priya Sharma" className={input} />
            <button className={btn}>Request release</button>
          </form>
          {s.releases.map((r) => (
            <div key={r.id} className="p-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] text-[12px] space-y-1.5">
              <b className="text-[var(--text-primary)]">{r.version}</b> <span className={badge}>{r.env}</span> <span className={badge}>{r.status.replace("_", " ")}</span>
              <div className={sub}>Requested by {r.requestedBy} · approved by {r.approvedBy ?? "—"} · previous {r.previousVersion ?? "—"} · {r.note}</div>
              <div className="flex flex-wrap gap-2">
                {r.status === "pending_approval" && <form action={approveReleaseAction}><input type="hidden" name="id" value={r.id} /><button className={small}>Approve (founder)</button></form>}
                {r.status === "approved" && <>
                  <form action={deployReleaseAction}><input type="hidden" name="id" value={r.id} /><button className={small}>Deploy</button></form>
                  <form action={deployReleaseAction}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="fail" value="1" /><button className={small}>Simulate failed deploy → rollback</button></form>
                </>}
              </div>
            </div>))}
        </section>
      </div></div>
    </AppShell>
  );
}
