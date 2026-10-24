import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import {
  ProjectStatusBadge,
  HealthIndicator,
  Button,
  ProjectIcon,
  EmptyState,
} from "@/components/ui/primitives";
import { AccessDenied } from "@/components/ui/access-denied";
import { RoleBadge } from "@/components/ui/role-badge";
import { Folder, X, Layers, GitBranch, GitCommit, ExternalLink, CheckCircle2 } from "lucide-react";
import { relativeTime } from "@/lib/utils";
import Link from "next/link";
import {
  PROTOTYPE_PROJECTS,
  PROTOTYPE_DIVISIONS,
  PROTOTYPE_PROJECT_HEALTH,
} from "@/lib/prototype-data";
import { getProjects } from "@/lib/server/projects";
import { getShellContext } from "@/lib/server/shell-context";
import { evaluateProjectHealth } from "@/lib/server/health";
import type { Project, Division, ProjectHealth } from "@/types";

export const metadata = {
  title: "Projects",
};

interface ProjectsPageProps {
  searchParams?: Promise<{ ventureId?: string }>;
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const activeVentureId =
    typeof resolvedSearchParams.ventureId === "string" ? resolvedSearchParams.ventureId : null;

  const { currentUser, ventures } = await getShellContext();

  const isVentureFiltered = Boolean(activeVentureId);
  const activeVenture = ventures.find((v) => v.id === activeVentureId);

  // If a specific venture was requested but is not in authorized ventures list
  const isUnauthorizedVenture = isVentureFiltered && ventures.length > 0 && !activeVenture;

  let projects: Project[] = PROTOTYPE_PROJECTS;
  let healthMap: Record<string, ProjectHealth> = PROTOTYPE_PROJECT_HEALTH.reduce(
    (acc, h) => {
      acc[h.projectId] = h;
      return acc;
    },
    {} as Record<string, ProjectHealth>
  );

  if (!isUnauthorizedVenture) {
    try {
      const liveProjects = await getProjects(activeVentureId ? { ventureId: activeVentureId } : undefined);
      if (liveProjects && liveProjects.length > 0) {
        projects = liveProjects;
        const liveHealthMap: Record<string, ProjectHealth> = {};
        for (const p of liveProjects) {
          liveHealthMap[p.id] = evaluateProjectHealth(p.id, []);
        }
        healthMap = liveHealthMap;
      } else if (activeVentureId) {
        // If live queried with ventureId and returned 0 projects, respect that
        projects = liveProjects;
      }
    } catch {
      // Fallback to prototype filtering
      if (activeVentureId) {
        projects = PROTOTYPE_PROJECTS.filter(
          (p) => p.ventureId === activeVentureId || p.divisionId === activeVentureId
        );
      }
    }
  }

  const byDivision = PROTOTYPE_DIVISIONS.map((div) => ({
    division: div,
    projects: projects.filter((p) => p.divisionId === div.id || p.ventureId === div.id),
  })).filter((d) => d.projects.length > 0);

  const ungrouped = projects.filter(
    (p) =>
      (!p.divisionId && !p.ventureId) ||
      (!PROTOTYPE_DIVISIONS.some((d) => d.id === p.divisionId || d.id === p.ventureId) &&
        byDivision.every((d) => !d.projects.some((proj) => proj.id === p.id)))
  );

  return (
    <AppShell
      currentUser={currentUser}
      projects={projects}
      ventures={ventures}
      activeVentureId={activeVentureId}
    >
      <Header
        title={activeVenture ? activeVenture.name : "Projects"}
        subtitle={
          activeVenture
            ? `Venture portfolio • ${projects.length} initiatives`
            : `${projects.length} active initiatives across organization`
        }
        actions={
          <div className="flex items-center gap-2">
            {activeVenture && (
              <Link
                href="/projects"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-[var(--radius-sm)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] transition-colors"
                title="View all ventures"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>All Ventures</span>
              </Link>
            )}
            <Button
              variant="primary"
              size="sm"
              icon={
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M8 2.5V13.5M2.5 8H13.5" />
                </svg>
              }
            >
              New Project
            </Button>
          </div>
        }
      />

      <div className="w-full flex-1 overflow-y-auto">
        <div className="w-full max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        {isUnauthorizedVenture ? (
          <AccessDenied
            title="Venture Inaccessible"
            message="You do not have permission to view projects in this venture, or the venture does not exist."
            actionHref="/projects"
            actionLabel="Return to All Projects"
          />
        ) : (
          <>
            {/* Active Venture Scope Banner */}
            {activeVenture && (
              <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                      {activeVenture.name}
                    </span>
                    <RoleBadge role={activeVenture.status} className="uppercase text-[10px]" />
                  </div>
                  {activeVenture.description && (
                    <p className="text-[12px] text-[var(--text-secondary)] truncate">
                      {activeVenture.description}
                    </p>
                  )}
                </div>

                <Link
                  href="/projects"
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)] rounded hover:bg-[var(--bg-hover)] transition-colors shrink-0"
                >
                  <X className="w-3 h-3" />
                  <span>Clear filter</span>
                </Link>
              </div>
            )}

            {projects.length === 0 ? (
              <div className="py-12">
                <EmptyState
                  icon={<Folder className="w-8 h-8 text-[var(--text-tertiary)] stroke-[1.5]" />}
                  title={activeVenture ? `No projects in ${activeVenture.name}` : "No projects found"}
                  description={
                    activeVenture
                      ? "This venture currently has no active projects. Create an initiative to track milestones, tasks, and research."
                      : "Your workspace has no active initiatives yet. Create your first project to start tracking work items, research, and metrics."
                  }
                />
              </div>
            ) : (
              <>
                {byDivision.map(({ division, projects: divProjects }) => (
                  <DivisionSection
                    key={division.id}
                    division={division}
                    projects={divProjects}
                    healthMap={healthMap}
                  />
                ))}

                {ungrouped.length > 0 && (
                  <DivisionSection
                    key="general"
                    division={{
                      id: "general",
                      name: activeVenture ? activeVenture.name : "General Initiatives",
                      description: "Active workspace initiatives",
                      ownerId: "",
                      createdAt: "",
                      updatedAt: "",
                    }}
                    projects={ungrouped}
                    healthMap={healthMap}
                  />
                )}
              </>
            )}
          </>
        )}
        </div>
      </div>
    </AppShell>
  );
}

function DivisionSection({
  division,
  projects,
  healthMap,
}: {
  division: Division;
  projects: Project[];
  healthMap: Record<string, ProjectHealth>;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <h2 className="text-[13px] font-semibold text-[var(--text-primary)] tracking-tight">
          {division.name}
        </h2>
        <span className="text-[11px] text-[var(--text-tertiary)] font-normal">
          ({projects.length})
        </span>
        <div className="flex-1 h-px bg-[var(--border-subtle)]" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project) => (
          <ProjectListCard
            key={project.id}
            project={project}
            health={healthMap[project.id]}
          />
        ))}
      </div>
    </section>
  );
}

function ProjectListCard({
  project,
  health,
}: {
  project: Project;
  health?: ProjectHealth;
}) {
  const commitShaShort = project.latestCommitSha ? project.latestCommitSha.slice(0, 7) : null;
  const commitUrl = project.githubRepoUrl && project.latestCommitSha
    ? `${project.githubRepoUrl}/commit/${project.latestCommitSha}`
    : project.githubRepoUrl || undefined;

  return (
    <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xs hover:border-[var(--border-default)] hover:shadow-md transition-all flex flex-col justify-between group h-full">
      <div className="space-y-3">
        {/* Title & Status Header */}
        <div className="flex items-start justify-between gap-3">
          <Link href={`/projects/${project.id}`} className="flex items-center gap-2.5 min-w-0 flex-1">
            <span
              className="w-7 h-7 rounded-[var(--radius-sm)] flex items-center justify-center shrink-0 border border-[var(--border-subtle)]"
              style={{
                background: project.color ? project.color + "22" : "var(--bg-hover)",
              }}
            >
              <ProjectIcon name={project.icon} className="w-3.5 h-3.5 text-[var(--text-primary)]" />
            </span>
            <div className="min-w-0">
              <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--brand)] transition-colors truncate">
                {project.name}
              </h3>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            {health && <HealthIndicator status={health.overallStatus} />}
            <ProjectStatusBadge status={project.status} />
          </div>
        </div>

        {/* Purpose Description */}
        <p className="text-[12px] text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
          {project.purpose}
        </p>

        {/* Real GitHub Repository & Sync Status Metadata */}
        {project.githubRepoUrl && (
          <div className="p-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-1.5 font-mono text-[var(--text-secondary)] truncate">
                <GitBranch className="w-3 h-3 text-[var(--brand)] shrink-0" />
                <span className="truncate">{project.githubOwner}/{project.githubRepoName || project.name}</span>
                <span className="text-[10px] px-1 py-0.2 rounded bg-[var(--bg-hover)] text-[var(--text-tertiary)]">
                  {project.githubDefaultBranch || "main"}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-500 font-medium">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  <span>Synced</span>
                </span>
                <a
                  href={project.githubRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
                  title="Open GitHub repository"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Latest Commit Evidence */}
            {project.latestCommitMessage && (
              <div className="space-y-1">
                <p className="text-[11px] text-[var(--text-secondary)] font-sans line-clamp-1 italic">
                  &ldquo;{project.latestCommitMessage}&rdquo;
                </p>
                <div className="flex items-center justify-between text-[10px] text-[var(--text-tertiary)] font-mono">
                  <div className="flex items-center gap-1.5">
                    {commitShaShort && (
                      <a
                        href={commitUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--brand)] hover:underline inline-flex items-center gap-0.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <GitCommit className="w-2.5 h-2.5" />
                        <span>{commitShaShort}</span>
                      </a>
                    )}
                    {project.latestCommitAuthor && (
                      <span>by @{project.latestCommitAuthor}</span>
                    )}
                  </div>
                  {(project.latestCommitDate || project.githubPushedAt) && (
                    <span>{relativeTime(project.latestCommitDate || project.githubPushedAt!)}</span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Activity Metrics & Link */}
      <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-tertiary)]">
        <Link
          href={`/projects/${project.id}`}
          className="hover:text-[var(--text-primary)] font-medium text-[var(--text-secondary)] flex items-center gap-1 transition-colors"
        >
          <span>Open Workspace</span>
          <span className="text-[10px]">→</span>
        </Link>

        <div className="flex items-center gap-2">
          {health?.lastActivityAt ? (
            <span>Active {relativeTime(health.lastActivityAt)}</span>
          ) : project.githubPushedAt ? (
            <span>Pushed {relativeTime(project.githubPushedAt)}</span>
          ) : (
            <span>Active recently</span>
          )}
        </div>
      </div>
    </div>
  );
}
