"use client";

import Link from "next/link";
import {
  Compass,
  Briefcase,
  AlertTriangle,
  Activity,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Layers,
  ChevronRight,
  Sparkles,
  Info,
} from "lucide-react";
import { cn, relativeTime, shortDate } from "@/lib/utils";
import {
  WorkStatusBadge,
  Button,
} from "@/components/ui/primitives";
import type {
  User,
  CompanyPulseData,
  Venture,
  Project,
  WorkItem,
  Entry,
  ActivityEvent,
} from "@/types";

interface CompanyPulseProps {
  currentUser: User;
  pulseData: CompanyPulseData;
}

export function CompanyPulse({ currentUser, pulseData }: CompanyPulseProps) {
  const {
    organizationName,
    timeContext,
    strategicPriorities,
    ventures,
    activeProjects,
    attentionRequired,
    recentActivity,
  } = pulseData;

  const isCreator = currentUser.role === "creator";
  const overdueCount = attentionRequired.overdueMilestones.length;
  const blockerCount = attentionRequired.blockers.length;
  const decisionCount = attentionRequired.pendingDecisions.length;
  const integrationFailureCount = attentionRequired.integrationFailures.length;
  const totalAttentionCount =
    overdueCount + blockerCount + decisionCount + integrationFailureCount;

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
      {/* ─── 1. Header (Editorial, Venture Intelligence Overview) ─── */}
      <header className="px-6 lg:px-10 pt-7 pb-5 border-b border-[var(--border-subtle)] shrink-0 bg-[var(--bg-base)] w-full">
        <div className="w-full max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
                {organizationName} · Venture Intelligence & Execution Platform
              </span>
            </div>
            <h1 className="text-[26px] font-bold text-[var(--text-primary)] tracking-tight">
              Company Pulse
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)] mt-1 flex flex-wrap items-center gap-2">
              <span>
                {isCreator
                  ? "Your authorized venture workspaces and active opportunities."
                  : "Executive overview of strategic direction, active ventures, risks, and verified execution."}
              </span>
              <span className="text-[var(--text-tertiary)]">·</span>
              <span className="text-[12px] text-[var(--text-tertiary)]" suppressHydrationWarning>
                {timeContext.formattedDate}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 self-start sm:self-auto">
            {!isCreator && (
              <Link href="/strategy">
                <Button variant="secondary" size="sm" icon={<Compass className="w-3.5 h-3.5" />}>
                  Strategy
                </Button>
              </Link>
            )}
            <Link href="/portfolio">
              <Button variant="secondary" size="sm" icon={<Briefcase className="w-3.5 h-3.5" />}>
                Portfolio
              </Button>
            </Link>
            <Link href="/submissions/new">
              <Button variant="primary" size="sm" icon={<Sparkles className="w-3.5 h-3.5" />}>
                {isCreator ? "Submit Opportunity" : "New Intake"}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ─── Scrollable Workspace ─── */}
      <main className="flex-1 overflow-y-auto w-full">
        <div className="w-full max-w-7xl mx-auto p-6 lg:p-10 space-y-9">

          {/* ─── 2. Strategic Priorities (Company Direction) ─── */}
          {!isCreator && (
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[var(--brand)]" />
                  <h2 className="text-[14px] font-semibold text-[var(--text-primary)] tracking-tight">
                    Strategic Priorities
                  </h2>
                  <span className="text-[11px] text-[var(--text-tertiary)]">
                    Company objectives & verified milestones
                  </span>
                </div>
                <Link
                  href="/strategy"
                  className="text-[12px] font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-1"
                >
                  Configure objectives <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {strategicPriorities.length === 0 ? (
                <div className="p-5 rounded-[var(--radius-md)] border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] text-[12.5px] text-[var(--text-secondary)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-semibold text-[var(--text-primary)]">
                      No strategic objectives currently configured in database
                    </p>
                    <p className="text-[var(--text-tertiary)] text-[12px] max-w-2xl leading-relaxed">
                      Crab Designer Platform links high-level company pillars directly to ventures, projects, and evidence.
                      Configure your company&apos;s strategic objectives in the Strategy module to track target outcomes without speculative metrics.
                    </p>
                  </div>
                  <Link href="/strategy">
                    <Button variant="secondary" size="sm">
                      Set Strategic Objectives
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {strategicPriorities.map((obj) => (
                    <div
                      key={obj.id}
                      className="p-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs space-y-2 hover:border-[var(--border-default)] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--bg-surface-nested)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                          {obj.timeHorizon}
                        </span>
                        <span className="text-[11px] font-medium capitalize text-[var(--text-tertiary)]">
                          {obj.status}
                        </span>
                      </div>
                      <h3 className="text-[13px] font-semibold text-[var(--text-primary)] line-clamp-1">
                        {obj.title}
                      </h3>
                      {obj.description && (
                        <p className="text-[11.5px] text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                          {obj.description}
                        </p>
                      )}
                      {obj.targetMetric && (
                        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
                          <span className="text-[var(--text-tertiary)]">Target:</span>
                          <span className="font-medium text-[var(--text-primary)]">
                            {obj.targetMetric}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ─── 3. Attention Required (Real, Deterministic Warnings) ─── */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className={cn("w-4 h-4", totalAttentionCount > 0 ? "text-amber-500" : "text-emerald-500")} />
                <h2 className="text-[14px] font-semibold text-[var(--text-primary)] tracking-tight">
                  Attention Required
                </h2>
                <span className="text-[11px] text-[var(--text-tertiary)]">
                  Overdue milestones, active blockers, pending decisions
                </span>
              </div>
              {totalAttentionCount > 0 && (
                <div className="flex items-center gap-1.5">
                  {blockerCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--semantic-blocked-bg)] text-[var(--semantic-blocked-fg)] border border-[var(--semantic-blocked-border)]">
                      {blockerCount} blocker{blockerCount > 1 ? "s" : ""}
                    </span>
                  )}
                  {overdueCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning-fg)] border border-[var(--semantic-warning-border)]">
                      {overdueCount} overdue
                    </span>
                  )}
                  {decisionCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-surface-nested)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                      {decisionCount} decision{decisionCount > 1 ? "s" : ""}
                    </span>
                  )}
                </div>
              )}
            </div>

            {totalAttentionCount === 0 ? (
              <div className="p-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-3 text-[12.5px] text-[var(--text-secondary)]">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  <strong>All tracked execution on schedule:</strong> Zero overdue milestones, unresolved blockers, or pending decision escalations.
                </span>
              </div>
            ) : (
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] overflow-hidden shadow-xs">
                {/* Immediate Blockers */}
                {attentionRequired.blockers.map((item) => (
                  <AttentionRow
                    key={item.id}
                    item={item}
                    type="blocker"
                    projects={activeProjects}
                  />
                ))}

                {/* Overdue Milestones */}
                {attentionRequired.overdueMilestones.map((item) => (
                  <AttentionRow
                    key={item.id}
                    item={item}
                    type="overdue_milestone"
                    projects={activeProjects}
                  />
                ))}

                {/* Pending Decisions */}
                {attentionRequired.pendingDecisions.map((entry) => (
                  <DecisionAttentionRow key={entry.id} entry={entry} />
                ))}
              </div>
            )}
          </section>

          {/* ─── 4. Portfolio Overview (Internal Crab vs Creator Ventures) ─── */}
          <section className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[var(--brand)]" />
                <h2 className="text-[14px] font-semibold text-[var(--text-primary)] tracking-tight">
                  Portfolio Overview
                </h2>
                <span className="text-[11px] text-[var(--text-tertiary)]">
                  Internal Crab ventures & external creator-led initiatives
                </span>
              </div>
              <Link
                href="/portfolio"
                className="text-[12px] font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-1"
              >
                View full portfolio <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {ventures.length === 0 ? (
              <div className="p-5 rounded-[var(--radius-md)] border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] text-[12.5px] text-[var(--text-secondary)] text-center py-8">
                <Layers className="w-6 h-6 text-[var(--text-tertiary)] mx-auto mb-2" />
                <p className="font-semibold text-[var(--text-primary)]">No ventures initialized</p>
                <p className="text-[var(--text-tertiary)] text-[12px] mt-1 max-w-md mx-auto">
                  Accepted opportunity submissions and strategic company initiatives convert into ventures here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ventures.map((venture) => (
                  <VentureCard
                    key={venture.id}
                    venture={venture}
                    projects={activeProjects.filter((p) => p.ventureId === venture.id)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* ─── 5. Activity Feed & Data Freshness (Two-Column Layout) ─── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
            {/* Recent Permission-Filtered Activity Feed */}
            <section className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[var(--text-secondary)]" />
                  <h2 className="text-[13px] font-semibold text-[var(--text-primary)] tracking-tight">
                    Recent Provenance Activity
                  </h2>
                </div>
                <Link
                  href="/activity"
                  className="text-[12px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Full audit log →
                </Link>
              </div>

              {recentActivity.length === 0 ? (
                <div className="p-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[12px] text-[var(--text-tertiary)]">
                  No verified operational activity recorded yet.
                </div>
              ) : (
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] overflow-hidden shadow-xs">
                  {recentActivity.slice(0, 6).map((event) => (
                    <ActivityProvenanceRow key={event.id} event={event} />
                  ))}
                </div>
              )}
            </section>

            {/* Data Freshness & Integration Provenance */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[var(--text-secondary)]" />
                <h2 className="text-[13px] font-semibold text-[var(--text-primary)] tracking-tight">
                  Data Freshness & Integrations
                </h2>
              </div>

              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4 shadow-xs">
                {/* Database state */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Primary Database
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-500">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Live (RLS enforced)
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-tertiary)]">
                    Direct transactional consistency with audit log provenance.
                  </p>
                </div>

                <div className="h-px bg-[var(--border-subtle)]" />

                {/* GitHub Engineering evidence state (Truthful representation) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                      GitHub Portfolio Intelligence
                    </span>
                    {pulseData.portfolioIntelligence && pulseData.portfolioIntelligence.importedProjectsCount > 0 ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {pulseData.portfolioIntelligence.importedProjectsCount} Repositories Connected
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">
                        Pending Setup
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                    {pulseData.portfolioIntelligence && pulseData.portfolioIntelligence.importedProjectsCount > 0
                      ? `${pulseData.portfolioIntelligence.importedProjectsCount} projects imported with live README intelligence and ${pulseData.portfolioIntelligence.totalObservedCommits} verified commits.`
                      : "External engineering evidence (commits, pull requests, CI/CD verification) requires GitHub App webhook connection."}
                  </p>
                  <div className="pt-1 flex items-center gap-3">
                    <Link
                      href="/integrations"
                      className="text-[11px] font-semibold text-[var(--brand)] hover:underline inline-flex items-center gap-1"
                    >
                      Manage Portfolio Repositories <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>

                <div className="h-px bg-[var(--border-subtle)]" />

                {/* Strict KPI policy statement */}
                <div className="flex items-start gap-2 text-[11px] text-[var(--text-tertiary)] leading-snug">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-60" />
                  <span>
                    Crab KPI Policy: Platform never manufactures speculative ARR, valuations, or automated percentages. Missing external data is reported as unavailable, never 0.
                  </span>
                </div>
              </div>
            </section>
          </div>

        </div>
      </main>
    </div>
  );
}

// ─── Sub-Components ────────────────────────────────────────────────

function AttentionRow({
  item,
  type,
  projects,
}: {
  item: WorkItem;
  type: "blocker" | "overdue_milestone";
  projects: Project[];
}) {
  const project = projects.find((p) => p.id === item.projectId);

  return (
    <Link
      href={`/projects/${item.projectId}`}
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 hover:bg-[var(--bg-hover)] transition-colors group cursor-pointer"
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <span
          className={cn(
            "w-2 h-2 rounded-full shrink-0 mt-1.5 sm:mt-0",
            type === "blocker" ? "bg-[var(--semantic-blocked-icon)]" : "bg-[var(--semantic-warning-icon)]"
          )}
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--text-primary)] transition-colors">
              {item.title}
            </span>
            {project && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[var(--bg-surface-nested)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                {project.name}
              </span>
            )}
            <span
              className={cn(
                "text-[10px] font-mono font-medium px-1.5 py-0.5 rounded uppercase tracking-wider",
                type === "blocker"
                  ? "bg-[var(--semantic-blocked-bg)] text-[var(--semantic-blocked-fg)] border border-[var(--semantic-blocked-border)]"
                  : "bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning-fg)] border border-[var(--semantic-warning-border)]"
              )}
            >
              {type === "blocker" ? "Active Blocker" : "Overdue Milestone"}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[var(--text-tertiary)] mt-1">
            {item.dueDate && (
              <span>Due: {shortDate(item.dueDate)}</span>
            )}
            {item.description && (
              <span className="line-clamp-1 text-[var(--text-tertiary)]">
                — {item.description}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <WorkStatusBadge status={item.status} />
      </div>
    </Link>
  );
}

function DecisionAttentionRow({ entry }: { entry: Entry }) {
  return (
    <Link
      href="/knowledge"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 hover:bg-[var(--bg-hover)] transition-colors group cursor-pointer"
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <span className="w-2 h-2 rounded-full shrink-0 bg-indigo-500 mt-1.5 sm:mt-0" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-semibold text-[var(--text-primary)]">
              {entry.title}
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Pending Sign-off
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
            Founder or lead decision record awaiting review.
          </p>
        </div>
      </div>
      <span className="text-[11px] font-medium text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)]">
        Review Decision &rarr;
      </span>
    </Link>
  );
}

function VentureCard({
  venture,
  projects,
}: {
  venture: Venture;
  projects: Project[];
}) {
  const isCreatorVenture = venture.origin === "creator";

  return (
    <Link
      href="/portfolio"
      className="flex flex-col justify-between p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] hover:shadow-xs transition-all group"
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <span
            className={cn(
              "text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded-full border",
              isCreatorVenture
                ? "bg-purple-500/10 text-purple-400 border-purple-500/20"
                : "bg-blue-500/10 text-blue-400 border-blue-500/20"
            )}
          >
            {isCreatorVenture ? "Creator-Led Venture" : "Internal Crab Venture"}
          </span>
          <span className="text-[11px] font-medium capitalize text-[var(--text-tertiary)]">
            Phase: {venture.status}
          </span>
        </div>

        <div>
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--brand)] transition-colors">
            {venture.name}
          </h3>
          {venture.description && (
            <p className="text-[12px] text-[var(--text-secondary)] line-clamp-2 mt-1 leading-relaxed">
              {venture.description}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-tertiary)]">
        <span>{projects.length} connected project{projects.length === 1 ? "" : "s"}</span>
        <span className="group-hover:text-[var(--text-primary)] transition-colors">
          Explore workspace &rarr;
        </span>
      </div>
    </Link>
  );
}

function ActivityProvenanceRow({ event }: { event: ActivityEvent }) {
  const isDecision = event.eventType.includes("decision");
  const isWork = event.eventType.includes("work_item");
  const isSubmission = event.eventType.includes("submission");
  const isVenture = event.eventType.includes("venture") || event.eventType.includes("project");

  let badgeLabel = "System Audit";
  let badgeColor = "bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)]";

  if (isDecision) {
    badgeLabel = "Decision Record";
    badgeColor = "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20";
  } else if (isWork) {
    badgeLabel = "Execution";
    badgeColor = "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
  } else if (isSubmission) {
    badgeLabel = "Opportunity";
    badgeColor = "bg-purple-500/10 text-purple-400 border border-purple-500/20";
  } else if (isVenture) {
    badgeLabel = "Portfolio";
    badgeColor = "bg-blue-500/10 text-blue-400 border border-blue-500/20";
  }

  return (
    <div className="px-4 py-2.5 flex items-center justify-between gap-3 text-[12px] hover:bg-[var(--bg-hover)] transition-colors">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className={cn("text-[10px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0", badgeColor)}>
          {badgeLabel}
        </span>
        <span className="text-[var(--text-secondary)] truncate">
          <span className="font-medium text-[var(--text-primary)]">
            {event.eventType.replace(/_/g, " ")}
          </span>
          {(event.metadata?.title as string | undefined) && (
            <span className="text-[var(--text-tertiary)] ml-1">
              &ldquo;{String(event.metadata.title)}&rdquo;
            </span>
          )}
        </span>
      </div>

      <span className="text-[10px] text-[var(--text-tertiary)] shrink-0" suppressHydrationWarning>
        {relativeTime(event.timestamp)}
      </span>
    </div>
  );
}
