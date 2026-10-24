import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { PROTOTYPE_CURRENT_USER, PROTOTYPE_PROJECTS } from "@/lib/prototype-data";

export default function ProjectsLoading() {
  return (
    <AppShell currentUser={PROTOTYPE_CURRENT_USER} projects={PROTOTYPE_PROJECTS}>
      <Header
        title="Projects"
        subtitle="Loading initiatives..."
      />

      <div className="w-full flex-1 overflow-y-auto">
        <div className="w-full max-w-7xl mx-auto p-6 lg:p-10 space-y-10">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-4 w-36 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] animate-pulse" />
            <div className="flex-1 h-px bg-[var(--border-subtle)]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-36 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between animate-pulse"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-[var(--radius-sm)] bg-[var(--bg-hover)] shrink-0" />
                    <div className="h-4 w-32 bg-[var(--bg-hover)] rounded-[var(--radius-xs)]" />
                  </div>
                  <div className="h-3 w-48 bg-[var(--bg-hover)] rounded-[var(--radius-xs)]" />
                </div>
                <div className="flex items-center justify-between pt-2">
                  <div className="h-4 w-16 bg-[var(--bg-hover)] rounded-full" />
                  <div className="h-3 w-14 bg-[var(--bg-hover)] rounded-[var(--radius-xs)]" />
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
      </div>
    </AppShell>
  );
}
