import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { VisibilityIndicator, Avatar, SectionHeader } from "@/components/ui/primitives";
import { relativeTime } from "@/lib/utils";
import Link from "next/link";
import { Info, Target, FlaskConical } from "lucide-react";
import {
  PROTOTYPE_ENTRIES,
} from "@/lib/prototype-data";
import { getShellContext } from "@/lib/server/shell-context";
import { getEntries } from "@/lib/server/entries";
import type { Entry } from "@/types";

export const metadata = {
  title: "Knowledge",
};

export default async function KnowledgePage() {
  const { currentUser, ventures } = await getShellContext();

  let knowledgeEntries: Entry[] = [];
  try {
    const liveEntries = await getEntries();
    knowledgeEntries = liveEntries.filter(
      (e) => (e.type === "research" || e.type === "decision") && e.visibility !== "private"
    );
  } catch {
    // Graceful fallback to prototype data in local offline dev mode
  }

  // If live database has no matching entries, use prototype entries as fallback
  if (knowledgeEntries.length === 0) {
    knowledgeEntries = PROTOTYPE_ENTRIES.filter(
      (e) => (e.type === "research" || e.type === "decision") && e.visibility !== "private"
    );
  }

  const decisions = knowledgeEntries.filter((e) => e.type === "decision");
  const research = knowledgeEntries.filter((e) => e.type === "research");

  return (
    <AppShell
      currentUser={currentUser}
      ventures={ventures}
    >
      <Header
        title="Knowledge"
        subtitle="Shared company memory, architecture decisions, and research"
      />

      <div className="w-full flex-1 overflow-y-auto p-6 lg:p-10">
        <div className="w-full max-w-7xl mx-auto space-y-8">
          {/* Notion Callout Box */}
          <div className="flex items-start gap-3 p-3.5 rounded-[var(--radius-md)] text-[12px] bg-white/[0.03] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
            <Info className="w-4 h-4 text-[var(--text-tertiary)] shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="font-semibold text-[var(--text-primary)]">Shared Company Memory:</strong> Decisions and research documented across projects with company-wide visibility are indexed here.
            </div>
          </div>

          {/* Decisions Section */}
          <section className="space-y-4">
            <SectionHeader
              title="Architecture & Product Decisions"
              subtitle={`(${decisions.length})`}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {decisions.map((entry) => (
                <KnowledgeCard key={entry.id} entry={entry} icon={<Target className="w-3.5 h-3.5 text-[var(--semantic-warning-icon)]" />} />
              ))}
            </div>
          </section>

          {/* Research Section */}
          <section className="space-y-4">
            <SectionHeader
              title="Research & Discovery"
              subtitle={`(${research.length})`}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {research.map((entry) => (
                <KnowledgeCard key={entry.id} entry={entry} icon={<FlaskConical className="w-3.5 h-3.5 text-[var(--semantic-info-icon)]" />} />
              ))}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}

function KnowledgeCard({ entry, icon }: { entry: Entry; icon?: React.ReactNode }) {
  return (
    <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xs hover:border-[var(--border-default)] hover:shadow-md hover:bg-[var(--bg-hover)] transition-all flex flex-col justify-between group">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {icon && <span className="shrink-0">{icon}</span>}
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--text-primary)] transition-colors truncate">
              {entry.title}
            </h3>
          </div>
          <VisibilityIndicator visibility={entry.visibility} />
        </div>

        <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed line-clamp-3">
          {entry.content}
        </p>
      </div>

      <div className="flex items-center gap-2.5 text-[11px] text-[var(--text-tertiary)] pt-3 mt-2 border-t border-[var(--border-subtle)]">
        {entry.author && (
          <div className="flex items-center gap-1.5">
            <Avatar name={entry.author.name} size="xs" />
            <span>{entry.author.name}</span>
          </div>
        )}
        {entry.publishedAt && (
          <>
            <span>·</span>
            <span suppressHydrationWarning>{relativeTime(entry.publishedAt)}</span>
          </>
        )}
        {entry.projectId && (
          <>
            <span className="ml-auto">
              <Link
                href={`/projects/${entry.projectId}`}
                className="hover:text-[var(--text-secondary)] transition-colors text-[11px]"
              >
                Project →
              </Link>
            </span>
          </>
        )}
      </div>
    </div>
  );
}
