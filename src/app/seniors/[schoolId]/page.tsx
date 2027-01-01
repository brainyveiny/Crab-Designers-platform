import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { getShellContext } from "@/lib/server/shell-context";
import { store } from "@/lib/hq/store";
import { TicketRow } from "@/components/hq/hq-client";
import { getSeniorsSnapshot } from "@/lib/hq/seniors-service";
import { rosterForSchool, admissionsForSchool } from "@/lib/hq/seniors-connector";
import { ticketsForSchool, isOpenTicket } from "@/lib/hq/phase1";
import { consumeGrant } from "@/lib/hq/phase3-store";
import { grantAction } from "@/app/hq/actions";

export const metadata = { title: "School — Seniors HQ" };
export const dynamic = "force-dynamic";

const fmt = (n: number) => n.toLocaleString("en-IN");
const when = (iso: string | null) => (iso ? iso.slice(0, 16).replace("T", " ") : "—");
const roleLabel: Record<string, string> = {
  student: "Student", teacher: "Teacher", parent: "Parent", school_admin: "School admin",
};
const chip = (active: boolean) =>
  `px-2.5 h-7 inline-flex items-center rounded-full border text-[12px] ${active ? "bg-[var(--bg-active)] text-[var(--text-primary)] border-[var(--border-default)]" : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"}`;

/**
 * Phase 2b school drilldown: per-school counts, basic roster preview
 * (name/role/class-or-subject/status only — no contact/PII), admissions,
 * and tickets raised by this school. Read-only; scoped access fail-closed
 * via getSeniorsSnapshot.
 */
export default async function SchoolPage({
  params,
  searchParams,
}: {
  params: Promise<{ schoolId: string }>;
  searchParams?: Promise<Record<string, string>>;
}) {
  const { schoolId } = await params;
  const sp = searchParams ? await searchParams : {};
  const { currentUser, ventures } = await getShellContext();
  const connector = await getSeniorsSnapshot({ orgRole: currentUser.role });
  const school = connector.ok ? connector.snapshot.schools.find((s) => s.id === schoolId) : undefined;
  const tickets = ticketsForSchool(store().tickets, schoolId);
  const openTickets = tickets.filter(isOpenTicket).length;
  // Phase 3 break-glass: roster hidden by default; valid ticket-linked grant required (audited per view).
  const rosterUnlocked = sp.grant ? consumeGrant(sp.grant, schoolId, currentUser.name) : false;

  return (
    <AppShell currentUser={currentUser} ventures={ventures} projects={[]}>
      <Header
        title={school ? school.name : "School"}
        subtitle="Seniors school drilldown · basic data only"
        actions={<Link href="/seniors" className="px-3 h-8 inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-secondary)]">← All schools</Link>}
      />
      <div className="flex-1 overflow-y-auto"><div className="max-w-7xl mx-auto p-5 lg:p-8 space-y-6">
        {!connector.ok && (
          <section className="p-4 rounded-[var(--radius-md)] border border-red-500/40 bg-red-500/10 text-[12px] text-[var(--text-secondary)]">
            <b className="text-[var(--text-primary)]">Seniors connector unavailable.</b> {connector.message} No school data is shown — fail-closed.
          </section>
        )}
        {connector.ok && !school && (
          <section className="p-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[12px] text-[var(--text-secondary)]">
            School <code>{schoolId}</code> not found in the current Seniors snapshot. <Link className="underline" href="/seniors">Back to all schools</Link>
          </section>
        )}
        {connector.ok && school && (
          <>
            {connector.snapshot.source === "demo" && (
              <div className="p-4 rounded-[var(--radius-md)] border border-amber-500/40 bg-amber-500/10 text-[12px] text-[var(--text-secondary)]">
                <b className="text-[var(--text-primary)]">DEMO adapter — synthetic school, synthetic people.</b> Basic roster preview only: name, role, class/subject, status. No email, phone, grades, fees or health data in HQ.
              </div>
            )}
            <section className="p-5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">{school.name} <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--bg-hover)] align-middle capitalize">{school.status}</span></h2>
              <p className="text-[12px] text-[var(--text-secondary)]">{school.city} · last activity {when(school.lastActivityAt)}</p>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mt-4">
                {([
                  ["Students", school.students], ["Teachers", school.teachers], ["Parents linked", school.parentsLinked],
                  ["School admins", school.admins], ["Classes", school.classes],
                  ["Admissions pending", school.admissionsPending], ["Open tickets", openTickets],
                ] as [string, number][]).map(([label, value]) => (
                  <div key={label} className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)]">
                    <div className="text-[11px] text-[var(--text-tertiary)]">{label}</div>
                    <div className="text-[20px] font-semibold text-[var(--text-primary)]">{fmt(value)}</div>
                  </div>
                ))}
              </div>
            </section>

            {!rosterUnlocked && (
              <section className="p-5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3">
                <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">🔒 Roster locked — break-glass only</h3>
                <p className="text-[12px] text-[var(--text-secondary)]">HQ sees counts above, not a browsable roster. To view basic roster for this school, link an open ticket raised by this school, state the reason, get a time-boxed grant (1–8h). Every grant and view is audit-chained. Demo ticket for this school: {tickets.find((t) => isOpenTicket(t))?.code ?? "none open"}.</p>
                {sp.grantError && <p className="text-[12px] text-red-400">Grant denied: {sp.grantError}</p>}
                <form action={grantAction} className="flex flex-wrap gap-2">
                  <input type="hidden" name="schoolId" value={school.id} />
                  <input name="ticketCode" required placeholder="Ticket code e.g. SEN-104" className="h-9 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)] w-40" />
                  <input name="reason" required placeholder="Reason (min 10 chars)" className="h-9 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)] flex-1 min-w-[200px]" />
                  <select name="hours" className="h-9 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)]"><option value="2">2 hours</option><option value="1">1 hour</option><option value="4">4 hours</option><option value="8">8 hours</option></select>
                  <button className="h-9 px-3 rounded-[var(--radius-sm)] bg-[var(--brand)] text-[var(--text-inverse)] text-[12px] font-medium">Request break-glass</button>
                </form>
              </section>
            )}
            {rosterUnlocked && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">People here — basic roster preview (break-glass grant active, view audited)</h3>
                <span className="text-[11px] text-[var(--text-tertiary)]">preview capped, full roster stays in Seniors</span>
                <span className="ml-auto flex gap-2">
                  {[["all", "Everyone"], ["student", "Students"], ["teacher", "Teachers"], ["parent", "Parents"], ["school_admin", "Admins"]].map(([v, label]) => (
                    <Link key={v} className={chip((sp.role ?? "all") === v)} href={`/seniors/${school.id}?grant=${sp.grant}${v === "all" ? "" : `&role=${v}`}`}>{label}</Link>
                  ))}
                </span>
              </div>
              <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
                {rosterForSchool(connector.snapshot, school.id, sp.role).map((r) => (
                  <div key={r.id} className="p-3 bg-[var(--bg-surface)] flex flex-wrap items-center gap-3 text-[12px]">
                    <span className="flex-1 min-w-[160px]"><b className="text-[var(--text-primary)]">{r.name}</b>
                      <span className="block text-[var(--text-tertiary)]">{r.classOrSubject} · last active {when(r.lastActiveAt)}</span></span>
                    <span className="px-1.5 py-0.5 rounded bg-[var(--bg-hover)]">{roleLabel[r.role] ?? r.role}</span>
                    <span className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] capitalize">{r.status}</span>
                  </div>
                ))}
                {rosterForSchool(connector.snapshot, school.id, sp.role).length === 0 && (
                  <div className="p-3 bg-[var(--bg-surface)] text-[12px] text-[var(--text-tertiary)]">No roster preview for this filter.</div>
                )}
              </div>
            </section>
            )}

            <div className="grid lg:grid-cols-2 gap-6 items-start">
              <section className="space-y-3">
                <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Admissions & new joins — this school</h3>
                <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
                  {admissionsForSchool(connector.snapshot, school.id).map((a) => (
                    <div key={a.id} className="p-3 bg-[var(--bg-surface)] text-[12px] flex items-center gap-2">
                      <span className="flex-1 min-w-[140px]"><b className="text-[var(--text-primary)]">{a.label}</b>
                        <span className="block text-[var(--text-tertiary)]">{roleLabel[a.role] ?? a.role} · {when(a.requestedAt)}</span></span>
                      <span className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] capitalize">{a.status}</span>
                    </div>
                  ))}
                  {admissionsForSchool(connector.snapshot, school.id).length === 0 && (
                    <div className="p-3 bg-[var(--bg-surface)] text-[12px] text-[var(--text-tertiary)]">No admissions in queue for this school.</div>
                  )}
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Tickets raised by this school ({openTickets} open)</h3>
                  <Link className="ml-auto text-[12px] underline text-[var(--text-secondary)]" href={`/tickets?project=seniors&school=${school.id}`}>Open in tickets inbox →</Link>
                </div>
                <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
                  {tickets.length ? tickets.map((t) => <TicketRow key={t.id} t={t} />) : (
                    <div className="p-3 bg-[var(--bg-surface)] text-[12px] text-[var(--text-tertiary)]">No tickets raised by this school yet.</div>
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </div></div>
    </AppShell>
  );
}
