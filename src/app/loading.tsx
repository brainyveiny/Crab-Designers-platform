export default function RootLoading() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-base)]">
      {/* Sidebar skeleton */}
      <aside className="w-60 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 flex flex-col gap-6 shrink-0 hidden md:flex">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-[var(--radius-md)] bg-[var(--bg-surface)] animate-pulse" />
          <div className="space-y-1.5 flex-1">
            <div className="h-3 w-24 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] animate-pulse" />
            <div className="h-2 w-16 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] animate-pulse" />
          </div>
        </div>

        <div className="space-y-2 flex-1">
          <div className="h-2.5 w-16 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] mb-3 animate-pulse" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-7 w-full rounded-[var(--radius-md)] bg-[var(--bg-surface)] animate-pulse opacity-60"
            />
          ))}
        </div>
      </aside>

      {/* Main content skeleton */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top header skeleton */}
        <div className="h-14 border-b border-[var(--border-subtle)] px-6 lg:px-10 flex items-center justify-between">
          <div className="h-4 w-32 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] animate-pulse" />
          <div className="h-7 w-20 bg-[var(--bg-surface)] rounded-[var(--radius-md)] animate-pulse" />
        </div>

        {/* Canvas skeleton */}
        <div className="flex-1 p-6 lg:p-10 space-y-6 overflow-hidden">
          <div className="h-6 w-48 bg-[var(--bg-surface)] rounded-[var(--radius-xs)] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-36 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between animate-pulse"
              >
                <div className="space-y-2.5">
                  <div className="h-4 w-3/4 bg-[var(--bg-hover)] rounded-[var(--radius-xs)]" />
                  <div className="h-3 w-1/2 bg-[var(--bg-hover)] rounded-[var(--radius-xs)]" />
                </div>
                <div className="flex items-center justify-between">
                  <div className="h-4 w-16 bg-[var(--bg-hover)] rounded-full" />
                  <div className="h-3 w-12 bg-[var(--bg-hover)] rounded-[var(--radius-xs)]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
