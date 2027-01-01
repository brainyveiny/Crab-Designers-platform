import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { getShellContext } from "@/lib/server/shell-context";
import { store } from "@/lib/hq/store";
import { getSeniorsSnapshot } from "@/lib/hq/seniors-service";
import { CRAB_ROOMS, seniorsAttention, seniorsHealth } from "@/lib/hq/seniors-room";

export const metadata = { title: "Crab House" };
export const dynamic = "force-dynamic";

/** Crab house entrance. One front door, rooms inside. Seniors is the first room. */
export default async function HomePage() {
  const { currentUser, ventures } = await getShellContext();
  const tickets = store().tickets.filter(t => t.projectId === "seniors");
  const connector = await getSeniorsSnapshot({ orgRole: currentUser.role });
  const snap = connector.ok ? connector.snapshot : undefined;
  const attention = seniorsAttention(tickets, snap);
  const health = seniorsHealth(connector.ok ? connector : { ok: false });

  return (
    <AppShell currentUser={currentUser} ventures={ventures} projects={[]}>
      <Header title="Crab House" subtitle="One front door. Each project is one room." />
      <div className="flex-1 overflow-y-auto"><div className="max-w-5xl mx-auto p-5 lg:p-8 space-y-6">
        <section className="p-5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Today</h2>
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
        </section>

        <section className="space-y-3">
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Rooms</h3>
          <div className="grid md:grid-cols-3 gap-3">
            {CRAB_ROOMS.map(room => room.href ? (
              <Link key={room.id} href={room.href} className="p-5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)]">
                <div className="text-[16px] font-semibold text-[var(--text-primary)]">{room.name} →</div>
                <p className="text-[12px] text-[var(--text-secondary)] mt-1">{room.note}</p>
                <p className="text-[12px] text-[var(--text-tertiary)] mt-3">{health.label} · {health.detail}</p>
                {snap && <p className="text-[12px] text-[var(--text-secondary)] mt-1">{snap.totals.schools} schools · {snap.totals.students.toLocaleString("en-IN")} students{snap.source === "demo" ? " · demo" : ""}</p>}
              </Link>
            ) : (
              <div key={room.id} className="p-5 rounded-[var(--radius-md)] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] opacity-60">
                <div className="text-[16px] font-semibold text-[var(--text-secondary)]">{room.name}</div>
                <p className="text-[12px] text-[var(--text-tertiary)] mt-1">{room.note}</p>
                <p className="text-[11px] text-[var(--text-tertiary)] mt-3">Coming later</p>
              </div>
            ))}
          </div>
        </section>
        <p className="text-[12px] text-[var(--text-tertiary)]">Local testing: direct entry, no login. Login will be added before real use.</p>
      </div></div>
    </AppShell>
  );
}
