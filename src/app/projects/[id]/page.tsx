import { notFound } from "next/navigation";
import { AppShell } from "@/components/shell/app-shell";
import { ProjectWorkspace } from "@/components/projects/project-workspace";
import { AccessDenied } from "@/components/ui/access-denied";
import {
  PROTOTYPE_PROJECTS,
  PROTOTYPE_WORK_ITEMS,
  PROTOTYPE_ENTRIES,
  PROTOTYPE_METRICS,
  PROTOTYPE_ACTIVITY,
} from "@/lib/prototype-data";
import { getProjectById, getProjects } from "@/lib/server/projects";
import { getShellContext } from "@/lib/server/shell-context";
import { getWorkItems } from "@/lib/server/work-items";
import { getEntries } from "@/lib/server/entries";
import { getMetrics } from "@/lib/server/metrics";
import { evaluateProjectHealth } from "@/lib/server/health";
import { getProjectIntelligence } from "@/lib/server/github-sync";
import { getProjectWorkflowGraph } from "@/lib/server/project-events";
import { ForbiddenError } from "@/lib/dal";
import type { Project, WorkItem, Entry, Metric, ProjectHealth, ProjectSection, ProjectWorkflowGraph } from "@/types";

interface ProjectPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params }: ProjectPageProps) {
  const { id } = await params;
  let name = "Project";
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    try {
      const p = await getProjectById(id);
      name = p.name;
    } catch {
      // Fallback
    }
  }
  if (name === "Project") {
    const proto = PROTOTYPE_PROJECTS.find((p) => p.id === id);
    if (proto) name = proto.name;
  }
  return {
    title: name,
  };
}

export default async function ProjectPage({ params, searchParams }: ProjectPageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const initialTab =
    typeof resolvedSearchParams.tab === "string"
      ? (resolvedSearchParams.tab as ProjectSection)
      : undefined;
  const initialAction =
    typeof resolvedSearchParams.action === "string"
      ? resolvedSearchParams.action
      : undefined;

  const { currentUser, ventures } = await getShellContext();

  let project: Project | undefined;
  let projectWorkItems: WorkItem[] = [];
  let projectEntries: Entry[] = [];
  let projectMetrics: Metric[] = [];
  let projectHealth: ProjectHealth | undefined;
  let workflowGraph: ProjectWorkflowGraph | undefined;
  let allProjects: Project[] = PROTOTYPE_PROJECTS;
  let accessDenied = false;

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  if (isUuid) {
    try {
      project = await getProjectById(id);
      try {
        const intel = await getProjectIntelligence(id);
        if (intel) project.intelligence = intel;
      } catch {
        // Fallback for unconfigured database
      }
      projectWorkItems = await getWorkItems(id);
      projectEntries = await getEntries(id);
      projectMetrics = await getMetrics(id);
      projectHealth = evaluateProjectHealth(id, projectWorkItems, projectEntries);
      try {
        workflowGraph = await getProjectWorkflowGraph(id);
      } catch {
        // Fallback for unconfigured or prototype DB
      }
      const liveProjects = await getProjects();
      if (liveProjects.length > 0) {
        allProjects = liveProjects;
      }
    } catch (err: unknown) {
      if (err instanceof ForbiddenError) {
        accessDenied = true;
      }
    }
  }

  if (accessDenied) {
    return (
      <AppShell
        currentUser={currentUser}
        projects={allProjects}
        ventures={ventures}
      >
        <AccessDenied
          title="Project Access Restricted"
          message="You do not have permission to access this project, or it belongs to another organization."
          actionHref="/projects"
          actionLabel="Return to Projects"
        />
      </AppShell>
    );
  }

  if (!project) {
    project = PROTOTYPE_PROJECTS.find((p) => p.id === id);
    if (!project) {
      notFound();
    }
    projectWorkItems = PROTOTYPE_WORK_ITEMS.filter((w) => w.projectId === id);
    projectEntries = PROTOTYPE_ENTRIES.filter((e) => e.projectId === id);
    projectMetrics = PROTOTYPE_METRICS.filter((m) => m.projectId === id);
    projectHealth = evaluateProjectHealth(id, projectWorkItems, projectEntries);
  }

  const projectActivity = PROTOTYPE_ACTIVITY.filter((a) => a.projectId === id);

  return (
    <AppShell
      currentUser={currentUser}
      projects={allProjects}
      ventures={ventures}
      activeVentureId={project.ventureId || null}
    >
      <ProjectWorkspace
        currentUser={currentUser}
        project={project}
        workItems={projectWorkItems}
        entries={projectEntries}
        metrics={projectMetrics}
        activity={projectActivity}
        health={projectHealth}
        workflowGraph={workflowGraph}
        initialTab={initialTab}
        initialAction={initialAction}
      />
    </AppShell>
  );
}
