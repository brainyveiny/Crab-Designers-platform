import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { getShellContext } from "@/lib/server/shell-context";
import { store } from "@/lib/hq/store";
import { store3 } from "@/lib/hq/phase3-store";
import { getSeniorsSnapshot } from "@/lib/hq/seniors-service";
import {
  CRAB_STANDARDS, KPI_DEFS, GOLDEN_PATHS, RETENTION, standardsScore, capStatus, computeKpis,
  verifyChain, accessReviewDue, allocateHqCost, catalogueHealth, privacyOverdue, slaBreached, slaDueAt,
} from "@/lib/hq/phase3";
import { signAction, spendAction, revokeGrantAction, privacyAction, closePrivacyAction, templateAction, accessReviewAction } from "./actions";

export const metadata = { title: "Designer Studio Control — Crab Designer Platform" };
export const dynamic = "force-dynamic";
const card = "p-5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3";
const h = "text-[14px] font-semibold text-[var(--text-primary)]";
const sub = "text-[12px] text-[var(--text-secondary)]";
const input = "h-9 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)]";
const btn = "h-9 px-3 rounded-[var(--radius-sm)] bg-[var(--brand)] text-[var(--text-inverse)] text-[12px] font-medium";
const badge = "px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[11px]";
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Phase 3: Top-10 conglomerate patterns as one control-plane page (synthetic demo). */
export default async function HqPage() {
  const { currentUser, ventures } = await getShellContext();
  const s3 = store3(); const tickets = store().tickets;
  const connector = await getSeniorsSnapshot({ orgRole: currentUser.role });
  const snap = connector.ok ? connector.snapshot : null;
  const kpis = computeKpis({
    tickets: tickets.filter((t) => t.projectId === "seniors"),
    students: snap?.totals.students ?? 0,
    activeSchools: snap ? snap.schools.filter((x) => x.status === "active" || x.status === "pilot").length : 0,
    admissionsPending: snap?.totals.admissionsPending ?? 0,
  });
  const chain = verifyChain(s3.audit);
  const alloc = allocateHqCost(30000, [{ projectId: "seniors", weight: 6 }, { projectId: "pratibha", weight: 2 }, { projectId: "pulse", weight: 2 }]);
  const breaches = tickets.filter((t) => slaBreached(t));

  return (
    <AppShell currentUser={currentUser} ventures={ventures} projects={[]}>
      <Header title="Designer Studio Control" subtitle="Phase 3 · Top 10 conglomerate patterns · synthetic demo, local only" actions={<Link href="/seniors" className="px-3 h-8 inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-secondary)]">Seniors HQ →</Link>} />
      <div className="flex-1 overflow-y-auto"><div className="max-w-7xl mx-auto p-5 lg:p-8 space-y-6">
        <div className="p-4 rounded-[var(--radius-md)] border border-amber-500/40 bg-amber-500/10 text-[12px] text-[var(--text-secondary)]">
          <b className="text-[var(--text-primary)]">Thin centre, autonomous projects.</b> HQ = control plane (identity, standards, caps, KPIs, tickets, audit). Operational/student data stays in each project&apos;s data plane — HQ sees counts, never a browsable child roster.
        </div>

        <section className={card}>
          <h3 className={h}>1–2 · Control/data plane + single-threaded owner <span className={badge}>Berkshire · Amazon</span></h3>
          <div className="grid md:grid-cols-3 gap-3">
            {s3.projects.map((p) => { const health = catalogueHealth(p, s3.signoffs); return (
              <div key={p.id} className="p-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] text-[12px] space-y-1">
                <b className="text-[var(--text-primary)]">{p.name}</b> <span className={badge}>{p.stage.replace("_", " ")}</span> <span className={badge}>health {health.score}%</span>
                <div className={sub}>Owner (one): <b className="text-[var(--text-primary)]">{p.owner}</b></div>
                <div className={sub}>Data plane: {p.dataPlane} · class: {p.dataClassification}</div>
                <div className={sub}>Next decision: {p.nextDecision}</div>
              </div>); })}
          </div>
        </section>

        <section className={card}>
          <h3 className={h}>3 · Weekly input KPIs — computed, never typed <span className={badge}>Amazon</span></h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {KPI_DEFS.map((d) => (
              <div key={d.key} className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)]">
                <div className="text-[11px] text-[var(--text-tertiary)]">{d.label}</div>
                <div className="text-[20px] font-semibold text-[var(--text-primary)]">{String(kpis[d.key as keyof typeof kpis])}</div>
                <div className="text-[11px] text-[var(--text-tertiary)]">{d.definition} · target {d.target}</div>
              </div>))}
          </div>
          <p className={sub}>Computed {kpis.computedAt.slice(0, 16).replace("T", " ")} UTC from connector snapshot + ticket store.</p>
        </section>

        <div className="grid lg:grid-cols-2 gap-6 items-start">
          <section className={card}>
            <h3 className={h}>4 · Standards contract <span className={badge}>Tata BEBP</span></h3>
            {s3.projects.map((p) => { const sc = standardsScore(p.id, s3.signoffs); return (
              <div key={p.id} className="text-[12px] space-y-1.5">
                <b className="text-[var(--text-primary)]">{p.name}</b> <span className={badge}>{sc.signed}/{sc.total} signed</span>
                <span className={badge}>{sc.canGoLive ? "✓ can go live" : `⛔ blocked: ${sc.criticalMissing.join(", ")}`}</span>
                <div className="flex flex-wrap gap-1.5">
                  {CRAB_STANDARDS.map((std) => s3.signoffs[p.id]?.[std.key]
                    ? <span key={std.key} className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[11px]" title={std.label}>✓ {std.key}</span>
                    : <form key={std.key} action={signAction}><input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="key" value={std.key} />
                        <button className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] text-[11px] hover:bg-[var(--bg-hover)]" title={std.label}>Sign {std.key}{std.critical ? " *" : ""}</button></form>)}
                </div>
              </div>); })}
            <p className={sub}>* critical — unsigned critical standard blocks go-live.</p>
          </section>

          <section className={card}>
            <h3 className={h}>5 · Capped Other Bets <span className={badge}>Alphabet</span></h3>
            {s3.projects.map((p) => (
              <div key={p.id} className="text-[12px] space-y-1">
                <b className="text-[var(--text-primary)]">{p.name}</b> <span className={badge}>{inr(p.spentInr)} / {inr(p.monthlyCapInr)}</span>
                <span className={badge}>{capStatus(p).replace("_", " ")}</span>
                <div className="h-2 rounded bg-[var(--bg-hover)] overflow-hidden"><div className={`h-full ${capStatus(p) === "over_cap" ? "bg-red-500" : capStatus(p) === "near_cap" ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${Math.min(100, (p.spentInr / p.monthlyCapInr) * 100)}%` }} /></div>
                <div className={sub}>Kill: {p.killCriteria} · Graduate: {p.graduateCriteria}</div>
              </div>))}
            <form action={spendAction} className="flex flex-wrap gap-2">
              <select name="projectId" className={input}>{s3.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              <input name="amount" type="number" min="1" placeholder="Spend ₹" required className={`${input} w-28`} />
              <button className={btn}>Record spend (over-cap blocked)</button>
            </form>
          </section>

          <section className={card}>
            <h3 className={h}>6 · Break-glass roster access <span className={badge}>NIST · DPDP</span></h3>
            <p className={sub}>No standing roster access — founder included. Open a school, link an open ticket for that school, give a reason, get ≤8h. Every grant/view/revoke is audit-chained.</p>
            {snap?.schools.map((sc) => <div key={sc.id} className="text-[12px]"><Link className="underline text-[var(--text-primary)]" href={`/seniors/${sc.id}`}>{sc.name}</Link> <span className="text-[var(--text-tertiary)]">counts public in HQ · roster break-glass only</span></div>)}
            {s3.grants.length === 0 && <p className={sub}>No active grants.</p>}
            {s3.grants.map((gr) => (
              <div key={gr.id} className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className={badge}>{gr.ticketCode}</span><span className="text-[var(--text-primary)]">{gr.person}</span>
                <span className={sub}>{gr.schoolId} · views {gr.views} · expires {gr.expiresAt.slice(0, 16).replace("T", " ")}{gr.revokedAt ? " · REVOKED" : ""}</span>
                {!gr.revokedAt && <form action={revokeGrantAction.bind(null, gr.id)} className="ml-auto"><button className="px-2 h-7 rounded border border-[var(--border-subtle)] text-[11px]">Revoke</button></form>}
              </div>))}
          </section>

          <section className={card}>
            <h3 className={h}>7 · Hash-chained audit + access review <span className={badge}>Berkshire</span></h3>
            <p className={sub}>Chain {chain.ok ? <b className="text-emerald-400">✓ verified ({s3.audit.length} entries, tamper-evident)</b> : <b className="text-red-400">⛔ broken at #{chain.brokenAt}</b>}
              {" "}· Last access review {s3.lastAccessReview.slice(0, 10)}{accessReviewDue(s3.lastAccessReview) ? " — ⚠ due" : ""}</p>
            <form action={accessReviewAction}><button className={btn}>Complete access review</button></form>
            <div className="space-y-1">{[...s3.audit].slice(-8).reverse().map((a) => (
              <div key={a.seq} className="text-[12px] text-[var(--text-secondary)]"><code className="text-[var(--text-tertiary)]">#{a.seq} {a.hash.slice(0, 8)}…</code> <b className="text-[var(--text-primary)]">{a.action}</b> {a.detail} <span className="text-[var(--text-tertiary)]">— {a.actor}</span></div>))}
            </div>
          </section>

          <section className={card}>
            <h3 className={h}>8 · HQ cost allocation <span className={badge}>Reliance</span></h3>
            <p className={sub}>HQ costs {inr(30000)}/month (demo) allocated by weight 6:2:2 — visible to every project, sums exactly. No invisible free HQ.</p>
            {alloc.map((a) => <div key={a.projectId} className="flex justify-between text-[12px]"><span className="text-[var(--text-primary)] capitalize">{a.projectId}</span><b className="text-[var(--text-primary)]">{inr(a.amountInr)}</b></div>)}
          </section>

          <section className={card}>
            <h3 className={h}>9 · Golden paths catalogue <span className={badge}>Backstage · studios</span></h3>
            {GOLDEN_PATHS.map((gp) => (
              <div key={gp.id} className="text-[12px] space-y-1">
                <b className="text-[var(--text-primary)]">{gp.name}</b> <span className={badge}>{gp.steps.length} steps</span>
                <div className={sub}>{gp.steps.join(" → ")}</div>
              </div>))}
            <form action={templateAction} className="flex flex-wrap gap-2">
              <select name="pathId" className={input}>{GOLDEN_PATHS.map((gp) => <option key={gp.id} value={gp.id}>{gp.name}</option>)}</select>
              <input name="label" placeholder="e.g. Demo School onboarding" required className={`${input} flex-1 min-w-[160px]`} />
              <button className={btn}>Start golden path</button>
            </form>
            {s3.templateRuns.map((r) => <div key={r.id} className="text-[12px] text-[var(--text-secondary)]">▶ {r.label} <span className="text-[var(--text-tertiary)]">({r.pathId}, {r.done}/{r.total} steps, by {r.actor})</span></div>)}
          </section>
        </div>

        <section className={card}>
          <h3 className={h}>10 · Privacy requests, retention, SLA & root-cause <span className={badge}>DPDP · Amazon</span></h3>
          <div className="grid lg:grid-cols-2 gap-6 items-start">
            <div className="space-y-2">
              <b className="text-[12px] text-[var(--text-primary)]">Privacy queue (metadata only in HQ)</b>
              {s3.privacy.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center gap-2 text-[12px]">
                  <span className={badge}>{r.type.replace("_", " ")}</span><span className="text-[var(--text-primary)]">{r.schoolName}</span>
                  <span className={sub}>due {r.dueAt.slice(0, 10)} · {r.status}{privacyOverdue(r) ? " · ⚠ OVERDUE" : ""}</span>
                  {r.status !== "closed" && <form action={closePrivacyAction.bind(null, r.id)} className="ml-auto"><button className="px-2 h-7 rounded border border-[var(--border-subtle)] text-[11px]">Close</button></form>}
                </div>))}
              <form action={privacyAction} className="flex flex-wrap gap-2">
                <select name="schoolId" className={input}><option value="demo-school-1">Demo Public School</option><option value="demo-school-2">Demo Vidyalaya</option><option value="demo-school-3">Demo International</option></select>
                <select name="type" className={input}><option value="access">Access</option><option value="correction">Correction</option><option value="deletion">Deletion</option><option value="consent_withdrawal">Consent withdrawal</option></select>
                <button className={btn}>Log request</button>
              </form>
              {RETENTION.map((r) => <div key={r.data} className="text-[12px] text-[var(--text-secondary)]"><b className="text-[var(--text-primary)]">{r.data}</b> — {r.rule} <span className="text-[var(--text-tertiary)]">({r.owner})</span></div>)}
            </div>
            <div className="space-y-2">
              <b className="text-[12px] text-[var(--text-primary)]">SLA breaches now ({breaches.length})</b>
              {breaches.length === 0 && <p className={sub}>None. Clocks: urgent 4h · high 24h · medium 72h · low 168h.</p>}
              {breaches.map((t) => <div key={t.id} className="text-[12px]"><Link className="underline text-[var(--text-primary)]" href="/tickets">{t.code}</Link> <span className={badge}>{t.priority}</span> <span className={sub}>{t.title} · due {slaDueAt(t).slice(0, 16).replace("T", " ")}</span></div>)}
              <p className={sub}>Complaints cannot resolve/close without a root-cause tag — enforced in the ticket store, blocked attempts are audited.</p>
            </div>
          </div>
        </section>
      </div></div>
    </AppShell>
  );
}
