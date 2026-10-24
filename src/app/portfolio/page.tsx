import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { Card, Button } from "@/components/ui/primitives";
import { FolderKanban } from "lucide-react";
import { cn } from "@/lib/utils";
import { getShellContext } from "@/lib/server/shell-context";
import { getProjects } from "@/lib/server/projects";
import type { Project, Venture } from "@/types";

export const metadata = {
  title: "Venture Portfolio — Crab Designer Platform",
};

export default async function PortfolioPage() {
  const { currentUser, ventures: rawVentures, isCreator } = await getShellContext();
  const ventures = isCreator
    ? rawVentures.filter((v) => v.leadId === currentUser.id || v.origin === "creator")
    : rawVentures;

  let projects: Project[] = [];
  try {
    projects = await getProjects();
  } catch {
    projects = [];
  }

  const internalVentures = ventures.filter((v) => v.origin !== "creator");
  const creatorVentures = ventures.filter((v) => v.origin === "creator");

  return (
    <AppShell currentUser={currentUser} projects={projects} ventures={ventures}>
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        <Header
          title="Portfolio"
          subtitle={
            isCreator
              ? "Your authorized venture workspaces and collaborative initiatives."
              : "Active internal Crab ventures and authorized creator-led partnerships."
          }
          actions={
            !isCreator ? (
              <Link href="/submissions">
                <Button variant="secondary" size="sm" icon={<FolderKanban className="w-3.5 h-3.5" />}>
                  Review Opportunities
                </Button>
              </Link>
            ) : undefined
          }
        />

        <div className="w-full flex-1 overflow-y-auto">
          <div className="w-full max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
          {/* Dual Venture Model Principle Banner */}
          <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-secondary)] space-y-1">
            <span className="font-semibold text-[var(--text-primary)]">
              Crab Venture Architecture:
            </span>
            <p className="text-[var(--text-tertiary)] leading-relaxed">
              Crab develops both internal company-initiated ventures and external creator-led partnerships.
              External creators retain legal ownership of their business and IP under their applicable agreements;
              Crab provides infrastructure, support, expertise, and coordination. Venture status reflects lifecycle phase, not legal entity incorporation.
            </p>
          </div>

          {/* Internal Crab Ventures */}
          {!isCreator && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                    Internal Crab Ventures ({internalVentures.length})
                  </h3>
                </div>
              </div>

              {internalVentures.length === 0 ? (
                <div className="p-4 rounded-[var(--radius-md)] border border-dashed border-[var(--border-default)] text-[12px] text-[var(--text-tertiary)]">
                  No internal ventures registered.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {internalVentures.map((venture) => (
                    <VentureDetailedCard
                      key={venture.id}
                      venture={venture}
                      projects={projects.filter((p) => p.ventureId === venture.id)}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* External Creator Ventures */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Creator-Led Ventures ({creatorVentures.length})
                </h3>
              </div>
            </div>

            {creatorVentures.length === 0 ? (
              <div className="p-4 rounded-[var(--radius-md)] border border-dashed border-[var(--border-default)] text-[12px] text-[var(--text-tertiary)]">
                {isCreator
                  ? "No creator-led ventures currently active for your account."
                  : "No external creator ventures currently registered. Accepted creator submissions can be converted from the Review Queue."}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {creatorVentures.map((venture) => (
                  <VentureDetailedCard
                    key={venture.id}
                    venture={venture}
                    projects={projects.filter((p) => p.ventureId === venture.id)}
                  />
                ))}
              </div>
            )}
          </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function VentureDetailedCard({
  venture,
  projects,
}: {
  venture: Venture;
  projects: Project[];
}) {
  const isCreatorVenture = venture.origin === "creator";

  return (
    <Card variant="default" padding="md" className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <span
          className={cn(
            "text-[11px] font-medium px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0",
            isCreatorVenture
              ? "bg-purple-500/10 text-purple-400 border-purple-500/20"
              : "bg-blue-500/10 text-blue-400 border-blue-500/20"
          )}
        >
          {isCreatorVenture ? "Creator-Led Venture" : "Internal Venture"}
        </span>
        <span className="text-[11px] font-medium capitalize text-[var(--text-tertiary)]">
          Stage: {venture.status}
        </span>
      </div>

      <div>
        <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
          {venture.name}
        </h4>
        {venture.description && (
          <p className="text-[12px] text-[var(--text-secondary)] mt-1 line-clamp-2 leading-relaxed">
            {venture.description}
          </p>
        )}
      </div>

      {projects.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
            Active Repositories & Initiatives
          </span>
          <div className="flex flex-wrap gap-1.5">
            {projects.slice(0, 5).map((p) => (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-default)] transition-colors"
              >
                <span className="truncate max-w-[130px]">{p.name}</span>
                {p.latestCommitSha && (
                  <span className="font-mono text-[9px] text-[var(--brand)]">
                    {p.latestCommitSha.slice(0, 6)}
                  </span>
                )}
              </Link>
            ))}
            {projects.length > 5 && (
              <span className="text-[11px] text-[var(--text-tertiary)] self-center">
                +{projects.length - 5} more
              </span>
            )}
          </div>
        </div>
      )}

      <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-tertiary)]">
        <span>{projects.length} connected repository initiative{projects.length === 1 ? "" : "s"}</span>
        <Link
          href={`/projects${venture.id ? `?ventureId=${venture.id}` : ""}`}
          className="text-[var(--brand)] font-medium hover:underline inline-flex items-center gap-1"
        >
          View projects &rarr;
        </Link>
      </div>
    </Card>
  );
}
