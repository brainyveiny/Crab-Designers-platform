import { AppShell } from "@/components/shell/app-shell";
import { PROTOTYPE_CURRENT_USER, PROTOTYPE_PROJECTS } from "@/lib/prototype-data";

export default function ProjectWorkspaceLoading() {
  return (
    <AppShell currentUser={PROTOTYPE_CURRENT_USER} projects={PROTOTYPE_PROJECTS}>
      <div className="flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        {/* Top utility bar skeleton */}
        <div className="flex items-center justify-between px-6 lg:px-12 h-11 shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)]">
          <div className="flex items-center gap-2">
            <div className="h-3 w-16 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] animate-pulse" />
            <span className="text-[var(--text-tertiary)] opacity-40">/</span>
            <div className="h-3 w-28 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] animate-pulse" />
          </div>
          <div className="h-6 w-20 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] animate-pulse" />
        </div>

        {/* Canvas skeleton */}
        <div className="flex-1 overflow-y-auto px-6 lg:px-12 py-8 max-w-5xl mx-auto w-full space-y-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--bg-surface)] animate-pulse" />
            <div className="h-7 w-64 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] animate-pulse" />
            <div className="h-4 w-96 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] animate-pulse" />
          </div>

          {/* Tab bar skeleton */}
          <div className="flex items-center gap-4 border-b border-[var(--border-subtle)] pb-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-4 w-16 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] animate-pulse"
              />
            ))}
          </div>

          {/* Main workspace section skeleton */}
          <div className="h-72 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4 animate-pulse">
            <div className="h-4 w-40 bg-[var(--bg-hover)] rounded-[var(--radius-xs)]" />
            <div className="space-y-2">
              <div className="h-3 w-full bg-[var(--bg-hover)] rounded-[var(--radius-xs)]" />
              <div className="h-3 w-5/6 bg-[var(--bg-hover)] rounded-[var(--radius-xs)]" />
              <div className="h-3 w-4/6 bg-[var(--bg-hover)] rounded-[var(--radius-xs)]" />
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
