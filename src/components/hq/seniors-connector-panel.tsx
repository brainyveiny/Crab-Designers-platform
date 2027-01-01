import Link from "next/link";
import type { SeniorsSnapshotResult } from "@/lib/hq/seniors-service";
import { searchSortSchools } from "@/lib/hq/seniors-connector";
import { openTicketsBySchool, type Ticket } from "@/lib/hq/phase1";

/**
 * Phase 2 read-only connector panel. Server-rendered; displays only what the
 * scoped service returned. Error/forbidden states show no numbers at all.
 */
const card = "p-5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]";
const tile = "p-3 rounded-[var(--radius-md)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)]";
const fmt = (n: number) => n.toLocaleString("en-IN");
const when = (iso: string) => iso.slice(0, 16).replace("T", " ");
const roleLabel: Record<string, string> = {
  student: "Students", teacher: "Teachers", parent: "Parents", school_admin: "School admins",
};

export function SeniorsConnectorPanel({ result, tickets = [], q = "", sort = "students" }: { result: SeniorsSnapshotResult; tickets?: Ticket[]; q?: string; sort?: string }) {
  if (!result.ok) {
    return (
      <section className="p-4 rounded-[var(--radius-md)] border border-red-500/40 bg-red-500/10 text-[12px] text-[var(--text-secondary)]">
        <b className="text-[var(--text-primary)]">
          {result.reason === "forbidden" ? "No scoped Seniors access." : "Seniors connector unavailable."}
        </b>{" "}
        {result.message}
        {result.code ? <span className="text-[var(--text-tertiary)]"> ({result.code})</span> : null}
        <div className="mt-1">No Seniors numbers are shown in this state — fail-closed, no demo substitution.</div>
      </section>
    );
  }

  const { snapshot: snap, stale, fetchedAt, warning } = result;
  const demo = snap.source === "demo";
  const metrics: [string, string, string][] = [
    ["Schools", fmt(snap.totals.schools), demo ? "demo" : "live"],
    ["Students", fmt(snap.totals.students), `+${fmt(snap.totals.newJoins7d)} joins / 7d`],
    ["Teachers", fmt(snap.totals.teachers), demo ? "demo" : "live"],
    ["Parents", fmt(snap.totals.parents), demo ? "demo" : "live"],
    ["Admissions pending", fmt(snap.totals.admissionsPending), "awaiting school approval"],
    ["Pilot requests open", fmt(snap.totals.pilotRequestsOpen), "from Request a School Pilot"],
  ];

  return (
    <div className="space-y-6">
      <div className={`p-4 rounded-[var(--radius-md)] border text-[12px] text-[var(--text-secondary)] ${demo ? "border-amber-500/40 bg-amber-500/10" : "border-emerald-500/40 bg-emerald-500/10"}`}>
        <b className="text-[var(--text-primary)]">
          {demo ? "Read-only connector: DEMO adapter — synthetic data, not real Seniors numbers." : "Read-only connector: LIVE Seniors endpoint."}
        </b>{" "}
        Fetched {when(fetchedAt)} UTC{stale ? " · STALE" : ""}. No writes or control actions — monitoring only.
        {warning ? <div className="mt-1 text-amber-300">{warning}</div> : null}
      </div>

      <section className={card}>
        <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Seniors at a glance {demo ? "(demo)" : ""}</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mt-4">
          {metrics.map(([label, value, delta]) => (
            <div key={label} className={tile}>
              <div className="text-[11px] text-[var(--text-tertiary)]">{label}</div>
              <div className="text-[20px] font-semibold text-[var(--text-primary)]">{value}</div>
              <div className="text-[11px] text-[var(--text-secondary)]">{delta}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
          {snap.usersByRole.map((u) => (
            <div key={u.role} className="text-[12px] text-[var(--text-secondary)]">
              <b className="text-[var(--text-primary)]">{roleLabel[u.role] ?? u.role}</b> · {fmt(u.count)} total · {fmt(u.active7d)} active 7d
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Schools — click a school for its people, admissions & tickets {demo ? "(demo)" : ""}</h3>
          <form method="get" action="/seniors" className="ml-auto flex gap-2">
            <input name="q" defaultValue={q} placeholder="Search school or city…" className="h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)]" />
            <select name="sort" defaultValue={sort} className="h-8 px-2 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)]">
              <option value="students">Most students</option><option value="teachers">Most teachers</option>
              <option value="tickets">Most open tickets</option><option value="recent">Recently active</option><option value="name">Name A–Z</option>
            </select>
            <button className="h-8 px-3 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]">Apply</button>
          </form>
        </div>
        <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
          {searchSortSchools(snap.schools, { q, sort, openTicketsBySchool: openTicketsBySchool(tickets) }).map((sc) => {
            const open = openTicketsBySchool(tickets).get(sc.id) ?? 0;
            return (
            <Link key={sc.id} href={`/seniors/${sc.id}`} className="p-3.5 bg-[var(--bg-surface)] flex flex-wrap items-center gap-3 text-[12px] hover:bg-[var(--bg-hover)]">
              <span className="flex-1 min-w-[180px]">
                <span className="block text-[13px] font-medium text-[var(--text-primary)]">{sc.name} <span className="text-[var(--text-tertiary)]">→</span></span>
                <span className="text-[var(--text-tertiary)]">{sc.city} · last activity {when(sc.lastActivityAt)}</span>
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[var(--bg-hover)] capitalize">{sc.status}</span>
              <span className="text-[var(--text-secondary)]">{fmt(sc.students)} students · {fmt(sc.teachers)} teachers · {fmt(sc.parentsLinked)} parents · {fmt(sc.admins)} admins · {fmt(sc.classes)} classes</span>
              <span className="text-[var(--text-secondary)]">{fmt(sc.admissionsPending)} admissions pending</span>
              <span className={`px-1.5 py-0.5 rounded border ${open ? "border-amber-500/40 text-amber-300" : "border-[var(--border-subtle)] text-[var(--text-tertiary)]"}`}>{open} open ticket{open === 1 ? "" : "s"}</span>
            </Link>); })}
          {searchSortSchools(snap.schools, { q, sort }).length === 0 && <div className="p-3.5 bg-[var(--bg-surface)] text-[12px] text-[var(--text-tertiary)]">No schools match “{q}”.</div>}
        </div>
        <p className="text-[11px] text-[var(--text-tertiary)]">Basic data only in HQ: counts + name/role/class-or-subject roster preview. No email, phone, grades, fees or health data — full records stay in Seniors.</p>
      </section>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="space-y-3">
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Admissions & new joins {demo ? "(demo)" : ""}</h3>
          <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
            {snap.admissions.map((a) => (
              <div key={a.id} className="p-3 bg-[var(--bg-surface)] text-[12px] flex items-center gap-2">
                <span className="flex-1 min-w-[140px]"><b className="text-[var(--text-primary)]">{a.label}</b>
                  <span className="block text-[var(--text-tertiary)]">{a.schoolName} · {roleLabel[a.role] ?? a.role} · {when(a.requestedAt)}</span></span>
                <span className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] capitalize">{a.status}</span>
              </div>
            ))}
            {snap.admissions.length === 0 && <div className="p-3 bg-[var(--bg-surface)] text-[12px] text-[var(--text-tertiary)]">No admissions in queue.</div>}
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Pilot requests {demo ? "(demo)" : ""}</h3>
          <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
            {snap.pilotRequests.map((p) => (
              <div key={p.id} className="p-3 bg-[var(--bg-surface)] text-[12px] flex items-center gap-2">
                <span className="flex-1 min-w-[140px]"><b className="text-[var(--text-primary)]">{p.schoolName}</b>
                  <span className="block text-[var(--text-tertiary)]">{p.city} · {p.contactRole} · {when(p.requestedAt)}</span></span>
                <span className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] capitalize">{p.status.replace(/_/g, " ")}</span>
              </div>
            ))}
            {snap.pilotRequests.length === 0 && <div className="p-3 bg-[var(--bg-surface)] text-[12px] text-[var(--text-tertiary)]">No pilot requests.</div>}
          </div>
        </section>
      </div>

      <section className="space-y-2">
        <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Recent Seniors activity {demo ? "(demo)" : ""}</h3>
        {snap.activity.map((e) => (
          <div key={e.id} className="text-[12px] text-[var(--text-secondary)]">
            <code className="text-[var(--text-tertiary)]">{e.kind}</code> {e.detail}
            {e.schoolName ? <span className="text-[var(--text-tertiary)]"> — {e.schoolName}</span> : null}
            <span className="text-[var(--text-tertiary)]"> · {when(e.at)}</span>
          </div>
        ))}
        {snap.activity.length === 0 && <p className="text-[12px] text-[var(--text-tertiary)]">No recent activity.</p>}
      </section>
    </div>
  );
}
