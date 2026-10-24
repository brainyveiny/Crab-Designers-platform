import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { Badge, VisibilityIndicator, ProjectIcon } from "@/components/ui/primitives";
import { relativeTime } from "@/lib/utils";
import {
  PROTOTYPE_PROJECTS,
  PROTOTYPE_ACTIVITY,
} from "@/lib/prototype-data";
import {
  Megaphone,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Link2,
  Lock,
} from "lucide-react";
import { getShellContext } from "@/lib/server/shell-context";
import type { ActivityEvent } from "@/types";

export const metadata = {
  title: "Activity",
};

const eventGroups: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  "entry.published": { label: "published", icon: Megaphone },
  "work_item.status_changed": { label: "changed status of", icon: RefreshCw },
  "work_item.done": { label: "completed", icon: CheckCircle2 },
  "work_item.blocked": { label: "flagged as blocked", icon: AlertCircle },
  "integration.synced": { label: "synced with", icon: Link2 },
};

export default async function ActivityPage() {
  const { currentUser, ventures } = await getShellContext();

  const byDay = PROTOTYPE_ACTIVITY.reduce(
    (acc, event) => {
      const day = new Date(event.timestamp).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      });
      if (!acc[day]) acc[day] = [];
      acc[day].push(event);
      return acc;
    },
    {} as Record<string, ActivityEvent[]>
  );

  return (
    <AppShell
      currentUser={currentUser}
      projects={PROTOTYPE_PROJECTS}
      ventures={ventures}
    >
      <Header
        title="Activity"
        subtitle="Permission-filtered timeline across all workspaces"
      />

      <div className="w-full flex-1 overflow-y-auto p-6 lg:p-10">
        <div className="w-full max-w-4xl mx-auto space-y-8">
          <div className="flex items-start gap-2.5 p-3 rounded-[var(--radius-md)] text-[12px] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
            <Lock className="w-4 h-4 text-[var(--text-tertiary)] shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Role-based Activity:</strong> Only events and project milestones you have permission to view are surfaced. Private notes and draft items remain hidden.
            </div>
          </div>

          {Object.entries(byDay).map(([day, events]) => (
            <section key={day} className="space-y-3">
              <div className="flex items-center gap-3">
                <h2 className="text-[12px] font-semibold text-[var(--text-secondary)] tracking-tight">
                  {day}
                </h2>
                <div className="flex-1 h-px bg-[var(--border-subtle)]" />
              </div>

              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] bg-[var(--bg-surface)] shadow-xs overflow-hidden">
                {events.map((event) => (
                  <ActivityRow key={event.id} event={event} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

function ActivityRow({ event }: { event: ActivityEvent }) {
  const group = eventGroups[event.eventType];
  const IconComponent = group?.icon;

  return (
    <div className="flex items-start gap-3 py-2.5 px-2 hover:bg-[var(--bg-hover)] rounded-[var(--radius-sm)] transition-colors group">
      <span className="mt-0.5 shrink-0 select-none text-[var(--text-tertiary)]">
        {IconComponent ? (
          <IconComponent className="w-4 h-4 text-[var(--text-tertiary)]" />
        ) : (
          <span className="text-[13px]">·</span>
        )}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[13px] text-[var(--text-secondary)] leading-snug">
            {event.actor && (
              <span className="font-semibold text-[var(--text-primary)]">
                {event.actor.name}{" "}
              </span>
            )}
            <span className="text-[var(--text-tertiary)]">{group?.label ?? event.eventType}</span>
            {(event.metadata?.title as string | undefined) && (
              <>
                {" "}
                <span className="text-[var(--text-primary)] font-medium">
                  &ldquo;{String(event.metadata.title)}&rdquo;
                </span>
              </>
            )}
            {event.project && (
              <>
                {" "}
                <span className="text-[var(--text-tertiary)]">in</span>{" "}
                <span className="text-[var(--text-secondary)] font-medium inline-flex items-center gap-1">
                  <ProjectIcon name={event.project.icon} className="w-3 h-3 text-[var(--text-tertiary)]" />
                  <span>{event.project.name}</span>
                </span>
              </>
            )}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <VisibilityIndicator visibility={event.visibility} />
            <span className="text-[10px] text-[var(--text-tertiary)]" suppressHydrationWarning>
              {relativeTime(event.timestamp)}
            </span>
          </div>
        </div>
        {event.source === "integration" && (
          <Badge variant="info" className="mt-1 text-[10px]">
            synced
          </Badge>
        )}
      </div>
    </div>
  );
}
