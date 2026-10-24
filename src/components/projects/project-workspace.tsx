"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { cn, relativeTime, shortDate } from "@/lib/utils";
import { TaskCreateDialog } from "@/components/projects/task-dialog";
import { updateWorkItemStatusAction, createEntryAction } from "@/app/projects/actions";
import {
  Avatar,
  WorkStatusBadge,
  ProjectStatusBadge,
  HealthIndicator,
  PriorityIndicator,
  VisibilityIndicator,
  FreshnessIndicator,
  EmptyState,
  SectionHeader,
  Button,
  ProjectIcon,
} from "@/components/ui/primitives";
import {
  Compass,
  CheckSquare,
  Megaphone,
  Lock,
  FlaskConical,
  Target,
  BarChart3,
  Clock,
  Table as TableIcon,
  Kanban,
  Search,
  FileText,
  CircleDot,
  AlertCircle,
  AlertTriangle,
  User as UserIcon,
  Calendar,
  HeartPulse,
  Folder,
  CheckCircle2,
  Wrench,
  GitBranch,
  Sparkles,
} from "lucide-react";
import type {
  User,
  Project,
  WorkItem,
  WorkItemStatus,
  Entry,
  Metric,
  ActivityEvent,
  ProjectHealth,
  ProjectSection,
  ProjectWorkflowGraph,
  Visibility,
} from "@/types";

import { ProjectIntelligenceView } from "@/components/projects/project-intelligence-view";
import { ProjectEventGraph } from "@/components/projects/project-event-graph";

// ─── Tab definitions ──────────────────────────────────────────────

interface Tab {
  id: ProjectSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ALL_TABS: Tab[] = [
  { id: "overview", label: "Overview", icon: Compass },
  { id: "intelligence", label: "Repo Intelligence", icon: Folder },
  { id: "graph", label: "Workflow Graph", icon: GitBranch },
  { id: "work", label: "Tasks & Work", icon: CheckSquare },
  { id: "updates", label: "Updates", icon: Megaphone },
  { id: "notes", label: "Private Notes", icon: Lock },
  { id: "research", label: "Research", icon: FlaskConical },
  { id: "decisions", label: "Decisions", icon: Target },
  { id: "metrics", label: "Metrics", icon: BarChart3 },
  { id: "history", label: "Activity", icon: Clock },
];

// ─── Project Workspace ────────────────────────────────────────────

interface ProjectWorkspaceProps {
  currentUser: User;
  project: Project;
  workItems: WorkItem[];
  entries: Entry[];
  metrics: Metric[];
  activity: ActivityEvent[];
  health?: ProjectHealth;
  workflowGraph?: ProjectWorkflowGraph;
  initialTab?: ProjectSection;
  initialAction?: string;
}

export function ProjectWorkspace({
  currentUser,
  project,
  workItems,
  entries,
  metrics,
  activity,
  health,
  workflowGraph,
  initialTab,
  initialAction,
}: ProjectWorkspaceProps) {
  const [projectEntries, setProjectEntries] = useState<Entry[]>(entries);
  const [activeTab, setActiveTab] = useState<ProjectSection>(() => {
    if (initialTab && ALL_TABS.some((t) => t.id === initialTab)) {
      return initialTab;
    }
    return "overview";
  });

  const enabledTabs = ALL_TABS.filter((tab) =>
    project.enabledSections.includes(tab.id) ||
    tab.id === "graph" ||
    (tab.id === "intelligence" && Boolean(project.githubRepoId || project.githubOwner))
  );

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
      {/* ─── Notion Breadcrumbs & Top Utility Bar ─── */}
      <div className="flex items-center justify-between px-6 lg:px-12 h-11 shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] text-[12px] select-none">
        <div className="flex items-center gap-1.5 text-[var(--text-tertiary)] min-w-0">
          <Link href="/projects" className="hover:text-[var(--text-primary)] transition-colors">
            Projects
          </Link>
          <span className="opacity-40">/</span>
          {project.division && (
            <>
              <span className="hover:text-[var(--text-primary)] transition-colors">{project.division.name}</span>
              <span className="opacity-40">/</span>
            </>
          )}
          <span className="text-[var(--text-primary)] font-medium truncate">
            {project.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--text-tertiary)] hidden sm:inline">
            Edited {relativeTime(project.updatedAt)}
          </span>
          <Button
            variant="secondary"
            size="xs"
            icon={
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 2.5V13.5M2.5 8H13.5" />
              </svg>
            }
          >
            Share
          </Button>
        </div>
      </div>

      {/* ─── Notion Document Canvas Header ─── */}
      <div className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-base)] pt-6 px-6 lg:px-12">
        <div className="max-w-6xl mx-auto space-y-4">
          {/* Notion Page Icon + Title */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="w-10 h-10 rounded-[var(--radius-md)] flex items-center justify-center bg-[var(--bg-hover)] border border-[var(--border-subtle)] select-none">
                <ProjectIcon name={project.icon} className="w-5 h-5 text-[var(--text-primary)]" />
              </div>
              <h1 className="text-[32px] font-bold text-[var(--text-primary)] tracking-tight leading-tight">
                {project.name}
              </h1>
              <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                {project.purpose}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 pt-2">
              <Button
                variant="secondary"
                size="sm"
                icon={<Megaphone className="w-3.5 h-3.5" />}
                onClick={() => setActiveTab("updates")}
              >
                Post Update
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M8 2.5V13.5M2.5 8H13.5" />
                  </svg>
                }
                onClick={() => setActiveTab("work")}
              >
                New Task
              </Button>
            </div>
          </div>

          {/* ─── Notion Page Properties Sheet (Iconic Key-Value Grid) ─── */}
          <div className="pt-2 pb-2 border-t border-[var(--border-subtle)] grid grid-cols-2 md:grid-cols-4 gap-y-2 gap-x-4 text-[12px]">
            {/* Status Property */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[var(--text-tertiary)] shrink-0 flex items-center gap-1.5 text-[11px]">
                <CircleDot className="w-3.5 h-3.5 text-[var(--text-tertiary)]" /> Status
              </span>
              <ProjectStatusBadge status={project.status} />
            </div>

            {/* Health Property */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[var(--text-tertiary)] shrink-0 flex items-center gap-1.5 text-[11px]">
                <HeartPulse className="w-3.5 h-3.5 text-[var(--text-tertiary)]" /> Health
              </span>
              {health ? <HealthIndicator status={health.overallStatus} /> : <span className="text-[var(--text-tertiary)]">—</span>}
            </div>

            {/* Division Property */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[var(--text-tertiary)] shrink-0 flex items-center gap-1.5 text-[11px]">
                <Folder className="w-3.5 h-3.5 text-[var(--text-tertiary)]" /> Division
              </span>
              <span className="text-[var(--text-secondary)] font-medium truncate">
                {project.division?.name ?? "General"}
              </span>
            </div>

            {/* Lead Property */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[var(--text-tertiary)] shrink-0 flex items-center gap-1.5 text-[11px]">
                <UserIcon className="w-3.5 h-3.5 text-[var(--text-tertiary)]" /> Owner
              </span>
              {project.owner ? (
                <div className="flex items-center gap-1.5 text-[var(--text-primary)] min-w-0">
                  <Avatar name={project.owner.name} size="xs" />
                  <span className="truncate">{project.owner.name}</span>
                </div>
              ) : (
                <span className="text-[var(--text-tertiary)]">Unassigned</span>
              )}
            </div>
          </div>

          {/* ─── Notion View Switcher Tabs ─── */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none -mb-px pt-2 border-t border-[var(--border-subtle)]">
            {enabledTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium transition-colors select-none whitespace-nowrap cursor-pointer",
                    isActive
                      ? "text-[var(--text-primary)] font-semibold"
                      : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
                  )}
                >
                  <TabIcon className="w-3.5 h-3.5 opacity-70" />
                  <span>{tab.label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--brand)] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ─── Tab Content Workspace ─── */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 lg:p-12 max-w-6xl mx-auto space-y-8">
          {activeTab === "overview" && (
            <OverviewTab
              workItems={workItems}
              health={health}
              metrics={metrics}
              entries={entries}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}
          {activeTab === "intelligence" && (
            <ProjectIntelligenceView
              project={project}
              intelligence={project.intelligence}
            />
          )}
          {activeTab === "graph" && (
            <ProjectEventGraph
              projectId={project.id}
              initialGraph={workflowGraph || {
                nodes: [],
                edges: [],
                totalEventCount: 0,
                sources: { crab: 0, github: 0 },
              }}
              currentUserId={currentUser.id}
            />
          )}
          {activeTab === "work" && (
            <WorkDatabaseTab
              projectId={project.id}
              workItems={workItems}
              autoOpenNew={initialAction === "new"}
            />
          )}
          {activeTab === "updates" && (
            <UpdatesTab
              projectId={project.id}
              currentUser={currentUser}
              entries={projectEntries.filter((e) => e.type === "update")}
              onCreated={(newEntry) => setProjectEntries((prev) => [newEntry, ...prev])}
            />
          )}
          {activeTab === "notes" && (
            <NotionNotesTab
              projectId={project.id}
              currentUser={currentUser}
              entries={projectEntries.filter((e) => e.type === "note")}
              onCreated={(newEntry) => setProjectEntries((prev) => [newEntry, ...prev])}
            />
          )}
          {activeTab === "research" && (
            <ResearchTab
              projectId={project.id}
              currentUser={currentUser}
              entries={projectEntries.filter((e) => e.type === "research")}
              onCreated={(newEntry) => setProjectEntries((prev) => [newEntry, ...prev])}
            />
          )}
          {activeTab === "decisions" && (
            <DecisionsTab
              projectId={project.id}
              currentUser={currentUser}
              entries={projectEntries.filter((e) => e.type === "decision")}
              onCreated={(newEntry) => setProjectEntries((prev) => [newEntry, ...prev])}
            />
          )}
          {activeTab === "metrics" && (
            <MetricsTab metrics={metrics} />
          )}
          {activeTab === "history" && (
            <HistoryTab activity={activity} />
          )}
          {!["overview", "intelligence", "work", "updates", "notes", "research", "decisions", "metrics", "history"].includes(activeTab) && (
            <EmptyState
              icon={<Wrench className="w-6 h-6 text-[var(--text-tertiary)]" />}
              title={`${enabledTabs.find((t) => t.id === activeTab)?.label ?? "Section"} coming soon`}
              description="This section will be available once connected to real data."
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Overview Tab (Notion Document Style) ──────────────────────────

function OverviewTab({
  workItems,
  health,
  metrics,
  entries,
  onNavigateTab,
}: {
  workItems: WorkItem[];
  health?: ProjectHealth;
  metrics: Metric[];
  entries: Entry[];
  onNavigateTab: (tab: ProjectSection) => void;
}) {
  const blocked = workItems.filter((w) => w.status === "blocked");
  const inProgress = workItems.filter((w) => w.status === "in_progress");
  const inReview = workItems.filter((w) => w.status === "in_review");
  const done = workItems.filter((w) => w.status === "done");
  const recentDecisions = entries.filter((e) => e.type === "decision").slice(0, 3);
  const activeWork = workItems.filter((w) => w.status !== "done" && w.status !== "cancelled").slice(0, 4);

  return (
    <div className="space-y-8">
      {/* 1. Notion Callout Banner for Health Assessment (If at risk or blocked) */}
      {health && (
        <div
          className={cn(
            "p-4 rounded-[var(--radius-lg)] border flex items-start gap-3.5 text-[13px] leading-relaxed transition-all shadow-xs",
            health.overallStatus === "blocked"
              ? "banner-blocked"
              : health.overallStatus === "at-risk"
              ? "banner-warning"
              : "banner-success"
          )}
        >
          <div className="shrink-0 mt-0.5">
            {health.overallStatus === "blocked" ? (
              <AlertCircle className="w-5 h-5 text-[var(--semantic-blocked-icon)]" />
            ) : health.overallStatus === "at-risk" ? (
              <AlertTriangle className="w-5 h-5 text-[var(--semantic-warning-icon)]" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[var(--semantic-success-icon)]" />
            )}
          </div>
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <strong className="font-semibold text-inherit">
                Health Assessment — {health.overallStatus === "on-track" ? "On Track" : health.overallStatus === "at-risk" ? "At Risk" : "Blocked"}
              </strong>
              {health.lastActivityAt && (
                <span className="text-[11px] opacity-85 font-medium text-inherit">
                  Updated {relativeTime(health.lastActivityAt)}
                </span>
              )}
            </div>
            <ul className="list-disc pl-4 space-y-0.5 text-[12.5px] text-inherit">
              {health.evidence.map((ev, i) => (
                <li key={i}>{ev}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 2. Open Notion Task Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-2.5 px-3 border-y border-[var(--border-subtle)] text-[12px]">
        <div className="flex flex-wrap items-center gap-5">
          <span className="text-[var(--text-tertiary)] font-medium">Work Stream:</span>

          <div className="flex items-center gap-1.5">
            <span className={cn("w-2 h-2 rounded-full", blocked.length > 0 ? "bg-[var(--semantic-blocked-icon)]" : "bg-neutral-600")} />
            <span className="text-[var(--text-secondary)]">Blocked</span>
            <span className={cn("font-semibold", blocked.length > 0 ? "text-[var(--semantic-blocked-fg)]" : "text-[var(--text-primary)]")}>
              {blocked.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--semantic-info-icon)]" />
            <span className="text-[var(--text-secondary)]">In Progress</span>
            <span className="font-semibold text-[var(--text-primary)]">{inProgress.length}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--semantic-warning-icon)]" />
            <span className="text-[var(--text-secondary)]">In Review</span>
            <span className="font-semibold text-[var(--text-primary)]">{inReview.length}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--semantic-success-icon)]" />
            <span className="text-[var(--text-secondary)]">Done</span>
            <span className="font-semibold text-[var(--text-primary)]">{done.length}</span>
          </div>
        </div>

        <button
          onClick={() => onNavigateTab("work")}
          className="text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          Open database view →
        </button>
      </div>

      {/* 3. Key Metrics (Notion Property Database Style) */}
      {metrics.length > 0 && (
        <section className="space-y-3">
          <SectionHeader
            title="Performance Metrics"
            action={
              <button
                onClick={() => onNavigateTab("metrics")}
                className="text-[12px] text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors cursor-pointer"
              >
                All metrics →
              </button>
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {metrics.map((metric) => (
              <NotionMetricPropertyCard key={metric.id} metric={metric} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Active Work Items & Recent Decisions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-2">
        <section className="space-y-3">
          <SectionHeader
            title="Current Sprint / Active Items"
            badge={
              activeWork.length > 0 ? (
                <span className="text-[11px] text-[var(--text-tertiary)] font-normal">
                  ({activeWork.length})
                </span>
              ) : undefined
            }
            action={
              <button
                onClick={() => onNavigateTab("work")}
                className="text-[12px] text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors cursor-pointer"
              >
                Full list →
              </button>
            }
          />

          <div className="border border-[var(--border-subtle)] rounded-[var(--radius-md)] divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]/40 overflow-hidden">
            {activeWork.map((item) => (
              <div
                key={item.id}
                className="p-3 flex items-center justify-between gap-3 hover:bg-[var(--bg-hover)] transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <WorkStatusBadge status={item.status} />
                  <span className="text-[13px] text-[var(--text-primary)] font-medium truncate">
                    {item.title}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  {item.owner && <Avatar name={item.owner.name} size="xs" />}
                  <PriorityIndicator priority={item.priority} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeader
            title="Recent Architectural Decisions"
            action={
              <button
                onClick={() => onNavigateTab("decisions")}
                className="text-[12px] text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors cursor-pointer"
              >
                All decisions →
              </button>
            }
          />

          {recentDecisions.length === 0 ? (
            <p className="text-[12px] text-[var(--text-tertiary)] py-4">
              No decisions recorded yet.
            </p>
          ) : (
            <div className="border border-[var(--border-subtle)] rounded-[var(--radius-md)] divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]/40 overflow-hidden">
              {recentDecisions.map((decision) => (
                <div
                  key={decision.id}
                  className="p-3 space-y-1 hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                      {decision.title}
                    </span>
                    <VisibilityIndicator visibility={decision.visibility} />
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-[var(--text-tertiary)]">
                    {decision.author && <span>{decision.author.name}</span>}
                    {decision.publishedAt && (
                      <>
                        <span>·</span>
                        <span>{relativeTime(decision.publishedAt)}</span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// ─── Notion Metric Property Card ──────────────────────────────────

function NotionMetricPropertyCard({ metric }: { metric: Metric }) {
  const isUnavailable = metric.freshness === "unavailable" || metric.value === null;

  return (
    <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xs hover:border-[var(--border-default)] hover:shadow-sm transition-all space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="text-[var(--text-secondary)] font-medium truncate">
          {metric.name}
        </span>
        <FreshnessIndicator freshness={metric.freshness} />
      </div>

      <div>
        {isUnavailable ? (
          <span className="text-[16px] font-medium text-[var(--text-tertiary)]">
            Unavailable
          </span>
        ) : (
          <div className="flex items-baseline gap-1.5">
            <span className="text-[19px] font-semibold text-[var(--text-primary)] tracking-tight">
              {metric.formattedValue ?? metric.value}
            </span>
            {metric.target !== null && (
              <span className="text-[11px] text-[var(--text-tertiary)]">
                / {metric.target}{metric.unit === "%" ? "%" : ""} target
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-[10px] text-[var(--text-tertiary)] pt-1">
        <span>{metric.period}</span>
        <span className="capitalize">{metric.category}</span>
      </div>
    </div>
  );
}

// ─── Notion Database Tab (Table & Board Views!) ───────────────────

function WorkDatabaseTab({
  projectId,
  workItems,
  autoOpenNew = false,
}: {
  projectId: string;
  workItems: WorkItem[];
  autoOpenNew?: boolean;
}) {
  const [items, setItems] = useState<WorkItem[]>(workItems);
  const [viewMode, setViewMode] = useState<"table" | "board">("table");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(autoOpenNew);
  const [createStatus, setCreateStatus] = useState<WorkItemStatus>("todo");
  const [mutationError, setMutationError] = useState<string | null>(null);

  const handleStatusChange = async (itemId: string, newStatus: WorkItemStatus) => {
    const originalItem = items.find((i) => i.id === itemId);
    const previousStatus = originalItem?.status;

    // Optimistic UI update
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, status: newStatus } : item))
    );
    setMutationError(null);

    // If UUID, persist to database
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(itemId)) {
      const res = await updateWorkItemStatusAction(itemId, projectId, newStatus);
      if (res && !res.success) {
        // Rollback optimistic update on failure to prevent false success state
        if (previousStatus) {
          setItems((prev) =>
            prev.map((item) => (item.id === itemId ? { ...item, status: previousStatus } : item))
          );
        }
        setMutationError(res.error || "Failed to update task status in database.");
      }
    }
  };

  const handleOpenCreate = (status: WorkItemStatus = "todo") => {
    setCreateStatus(status);
    setIsCreateOpen(true);
  };

  const handleTaskCreated = (newTask: WorkItem) => {
    setItems((prev) => [newTask, ...prev]);
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchSearch =
        searchQuery === "" ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.owner?.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === "all" || item.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [items, searchQuery, statusFilter]);

  const columnTitles: Record<WorkItemStatus, string> = {
    todo: "To Do",
    in_progress: "In Progress",
    in_review: "In Review",
    blocked: "Blocked",
    done: "Done",
    cancelled: "Cancelled",
  };

  return (
    <div className="space-y-4">
      {mutationError && (
        <div
          role="alert"
          className="flex items-center justify-between p-3 rounded-[var(--radius-md)] bg-[var(--semantic-error-bg)] border border-[var(--semantic-error-border)] text-[var(--semantic-error-fg)] text-[12px] animate-in fade-in duration-150"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[var(--semantic-error-icon)] shrink-0" />
            <span>{mutationError}</span>
          </div>
          <button
            type="button"
            onClick={() => setMutationError(null)}
            className="text-xs font-medium underline underline-offset-2 hover:opacity-80 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Notion Database Controls Bar - Standardized h-8 controls, perfect vertical alignment */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
        {/* Left View Switcher */}
        <div className="flex items-center gap-1 bg-[var(--bg-surface)] p-0.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] h-8 shrink-0">
          <button
            onClick={() => setViewMode("table")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1 text-[12px] font-medium rounded-[var(--radius-sm)] transition-colors cursor-pointer h-7",
              viewMode === "table"
                ? "bg-[var(--text-primary)] text-[var(--text-inverse)] shadow-xs"
                : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
            )}
            aria-label="Switch to Table view"
          >
            <TableIcon className="w-3.5 h-3.5" /> Table
          </button>
          <button
            onClick={() => setViewMode("board")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1 text-[12px] font-medium rounded-[var(--radius-sm)] transition-colors cursor-pointer h-7",
              viewMode === "board"
                ? "bg-[var(--text-primary)] text-[var(--text-inverse)] shadow-xs"
                : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
            )}
            aria-label="Switch to Board view"
          >
            <Kanban className="w-3.5 h-3.5" /> Board
          </button>
        </div>

        {/* Right Search, Filter & Quick Add */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="h-8 w-40 sm:w-52 pl-7 pr-2.5 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] outline-none focus:border-[var(--border-default)] focus:ring-1 focus:ring-[var(--focus-ring)] transition-all"
            />
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--text-tertiary)] pointer-events-none" />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 px-2.5 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-secondary)] outline-none cursor-pointer focus:border-[var(--border-default)]"
            aria-label="Filter tasks by status"
          >
            <option value="all">All Statuses ({items.length})</option>
            <option value="blocked">Blocked</option>
            <option value="in_progress">In Progress</option>
            <option value="in_review">In Review</option>
            <option value="todo">To Do</option>
            <option value="done">Done</option>
          </select>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleOpenCreate("todo")}
            className="h-8 text-[12px]"
          >
            + Add Task
          </Button>
        </div>
      </div>

      {/* Notion Table View */}
      {/* Notion Table View */}
      {viewMode === "table" ? (
        <div className="border border-[var(--border-subtle)] rounded-[var(--radius-md)] overflow-x-auto bg-[var(--bg-surface)] shadow-xs">
          <table className="w-full min-w-[780px] text-left text-[12px] border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] text-[11px] font-semibold uppercase tracking-wider select-none">
                <th className="py-2.5 px-3 w-20 border-r border-[var(--border-subtle)]">
                  Key
                </th>
                <th className="py-2.5 px-3 min-w-[260px] border-r border-[var(--border-subtle)]">
                  <span className="flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
                    <FileText className="w-3.5 h-3.5 text-[var(--text-tertiary)]" /> Task Name
                  </span>
                </th>
                <th className="py-2.5 px-3 w-36 border-r border-[var(--border-subtle)]">
                  <span className="flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
                    <CircleDot className="w-3.5 h-3.5 text-[var(--text-tertiary)]" /> Status
                  </span>
                </th>
                <th className="py-2.5 px-3 w-28 border-r border-[var(--border-subtle)]">
                  <span className="flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
                    <AlertCircle className="w-3.5 h-3.5 text-[var(--text-tertiary)]" /> Priority
                  </span>
                </th>
                <th className="py-2.5 px-3 w-36 border-r border-[var(--border-subtle)]">
                  <span className="flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
                    <UserIcon className="w-3.5 h-3.5 text-[var(--text-tertiary)]" /> Assignee
                  </span>
                </th>
                <th className="py-2.5 px-3 w-28">
                  <span className="flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
                    <Calendar className="w-3.5 h-3.5 text-[var(--text-tertiary)]" /> Due Date
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredItems.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-[var(--bg-hover)] transition-colors group"
                >
                  <td className="py-2.5 px-3 border-r border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-tertiary)]">
                    <span className="px-1.5 py-0.5 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[10px] font-medium">
                      {item.id.replace("wi_", "").slice(0, 7).toUpperCase()}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-[var(--text-primary)] border-r border-[var(--border-subtle)]">
                    <span className="block group-hover:text-[var(--text-primary)] transition-colors">
                      {item.title}
                    </span>
                  </td>
                  <td className="py-2 px-3 border-r border-[var(--border-subtle)]">
                    <select
                      value={item.status}
                      onChange={(e) => handleStatusChange(item.id, e.target.value as WorkItemStatus)}
                      className="text-[11px] font-medium bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)] rounded px-1.5 py-0.5 outline-none cursor-pointer hover:border-[var(--border-default)]"
                      aria-label={`Change status for ${item.title}`}
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="in_review">In Review</option>
                      <option value="blocked">Blocked</option>
                      <option value="done">Done</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3 border-r border-[var(--border-subtle)]">
                    <PriorityIndicator priority={item.priority} />
                  </td>
                  <td className="py-2.5 px-3 border-r border-[var(--border-subtle)]">
                    {item.owner ? (
                      <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                        <Avatar name={item.owner.name} size="xs" />
                        <span className="truncate">{item.owner.name}</span>
                      </div>
                    ) : (
                      <span className="text-[var(--text-tertiary)]">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-[var(--text-tertiary)]">
                    {item.dueDate ? shortDate(item.dueDate) : "—"}
                  </td>
                </tr>
              ))}
              {/* Notion-style "+ New Task" interactive row */}
              <tr
                onClick={() => handleOpenCreate("todo")}
                className="hover:bg-[var(--bg-hover)] transition-colors cursor-pointer text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                <td colSpan={6} className="py-2.5 px-3 text-[12px]">
                  <span className="flex items-center gap-2">
                    <span className="text-[14px] leading-none font-bold">+</span> New task
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        /* Notion Board / Kanban View */
        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
          {(["todo", "in_progress", "in_review", "done"] as WorkItemStatus[]).map((colStatus) => {
            const colItems = filteredItems.filter((i) => i.status === colStatus);
            return (
              <div
                key={colStatus}
                className="space-y-2.5 bg-[var(--bg-surface-nested)] p-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] min-w-[260px] flex-1 max-w-[340px] shrink-0"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between text-[12px] px-1 font-semibold text-[var(--text-secondary)]">
                  <div className="flex items-center gap-1.5">
                    <span>{columnTitles[colStatus]}</span>
                    <span className="text-[11px] font-normal px-1.5 py-0.2 rounded-full bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                      {colItems.length}
                    </span>
                  </div>
                  <button
                    onClick={() => handleOpenCreate(colStatus)}
                    className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
                    title={`Add task to ${columnTitles[colStatus]}`}
                  >
                    +
                  </button>
                </div>

                {/* Column Items or Clean Empty State */}
                <div className="space-y-2 min-h-[140px]">
                  {colItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] hover:bg-[var(--bg-hover)] transition-all space-y-2 shadow-xs group"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-mono text-[var(--text-tertiary)] px-1 py-0.2 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)]">
                          {item.id.replace("wi_", "").slice(0, 7).toUpperCase()}
                        </span>
                        <PriorityIndicator priority={item.priority} />
                      </div>

                      <p className="text-[13px] font-medium text-[var(--text-primary)] leading-snug">
                        {item.title}
                      </p>

                      <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--border-subtle)]/60">
                        {item.owner ? (
                          <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                            <Avatar name={item.owner.name} size="xs" />
                            <span className="text-[11px] truncate max-w-[100px]">{item.owner.name.split(" ")[0]}</span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[var(--text-tertiary)]">Unassigned</span>
                        )}

                        <div className="flex items-center gap-1 text-[10px]">
                          <select
                            value={item.status}
                            onChange={(e) => handleStatusChange(item.id, e.target.value as WorkItemStatus)}
                            className="bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)] rounded px-1.5 py-0.5 outline-none cursor-pointer"
                            aria-label={`Move ${item.title}`}
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="in_review">In Review</option>
                            <option value="done">Done</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Empty Column drop-zone representation */}
                  {colItems.length === 0 && (
                    <div className="py-6 px-3 border border-dashed border-[var(--border-subtle)] rounded-[var(--radius-md)] text-center space-y-1 bg-[var(--bg-surface)]/20">
                      <p className="text-[11px] text-[var(--text-tertiary)]">No tasks in {columnTitles[colStatus]}</p>
                      <button
                        onClick={() => handleOpenCreate(colStatus)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
                      >
                        + Add task
                      </button>
                    </div>
                  )}

                  {colItems.length > 0 && (
                    <button
                      onClick={() => handleOpenCreate(colStatus)}
                      className="w-full text-left py-1.5 px-2 rounded text-[11.5px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                    >
                      + Add task
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Accessible Radix Task Creation Dialog */}
      <TaskCreateDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        projectId={projectId}
        defaultStatus={createStatus}
        onTaskCreated={handleTaskCreated}
      />
    </div>
  );
}

// ─── Entry Composer Component ─────────────────────────────────────

interface EntryComposerCardProps {
  projectId: string;
  type: "note" | "update" | "research" | "decision";
  currentUser: User;
  onCreated: (entry: Entry) => void;
  defaultVisibility?: Visibility;
  lockVisibility?: boolean;
}

function EntryComposerCard({
  projectId,
  type,
  currentUser,
  onCreated,
  defaultVisibility = "project",
  lockVisibility = false,
}: EntryComposerCardProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState<Visibility>(defaultVisibility);
  const [reversibility, setReversibility] = useState<"type_1" | "type_2">("type_2");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await createEntryAction({
        projectId,
        type,
        title: title.trim(),
        content: content.trim(),
        visibility,
        ...(type === "decision" ? { reversibility } : {}),
      });

      if (res.success && res.data) {
        onCreated(res.data);
        setTitle("");
        setContent("");
      } else {
        setError(res.error || "Failed to create entry");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error creating entry");
    } finally {
      setIsSubmitting(false);
    }
  };

  const typeLabels: Record<string, string> = {
    note: "Personal Note",
    update: "Broadcast Update",
    research: "Research Study",
    decision: "Company Decision Record (CDR)",
  };

  return (
    <form onSubmit={handleSubmit} className="p-5 rounded-[var(--radius-xl)] bg-[var(--bg-surface)]/70 border border-[var(--border-subtle)] space-y-3 shadow-xs">
      <div className="flex items-center justify-between gap-3 text-xs pb-1 border-b border-[var(--border-subtle)]/60">
        <span className="font-semibold text-[var(--text-primary)]">
          + New {typeLabels[type]}
        </span>
        <div className="flex items-center gap-2">
          {type === "decision" && (
            <select
              value={reversibility}
              onChange={(e) => setReversibility(e.target.value as "type_1" | "type_2")}
              className="text-[11px] bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)] rounded px-2 py-0.5 outline-none cursor-pointer"
            >
              <option value="type_2">Type 2 (Reversible / 2-Way Door)</option>
              <option value="type_1">Type 1 (Irreversible / 1-Way Door)</option>
            </select>
          )}

          {!lockVisibility ? (
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as Visibility)}
              className="text-[11px] bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)] rounded px-2 py-0.5 outline-none cursor-pointer"
            >
              <option value="project">Project Team</option>
              <option value="company">Publish to Knowledge (Company-wide)</option>
              <option value="private">Private (Only me)</option>
            </select>
          ) : (
            <span className="flex items-center gap-1 text-[11px] text-[var(--text-tertiary)] font-medium">
              <Lock className="w-3 h-3" /> Private Note
            </span>
          )}
        </div>
      </div>

      <input
        type="text"
        placeholder={`Title for this ${type}...`}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full bg-transparent text-[16px] font-bold text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] outline-none"
        required
      />

      <textarea
        placeholder={
          type === "note"
            ? "Rough thoughts, estimates, ideas..."
            : type === "update"
            ? "Announcement, sprint demo notes, or milestone highlights..."
            : type === "research"
            ? "User interview findings, benchmark results, technical feasibility studies..."
            : "Context, problem statement, trade-offs considered, and decided course of action..."
        }
        rows={3}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="w-full bg-transparent text-[13px] text-[var(--text-secondary)] placeholder:text-[var(--text-placeholder)] outline-none resize-none leading-relaxed"
      />

      {visibility === "company" && (type === "research" || type === "decision") && (
        <div className="p-2 rounded bg-indigo-500/10 border border-indigo-500/20 text-[11px] text-indigo-300 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Publishing company-wide: this entry will be indexed in the <strong>/knowledge</strong> library.</span>
        </div>
      )}

      {error && (
        <div className="text-[11px] text-red-400 font-medium">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-tertiary)]">
        <span>Author: {currentUser.name}</span>
        <Button
          type="submit"
          variant="primary"
          size="xs"
          disabled={isSubmitting || !title.trim()}
        >
          {isSubmitting ? "Publishing..." : visibility === "company" ? "Publish to Knowledge" : "Post Entry"}
        </Button>
      </div>
    </form>
  );
}

// ─── Notion Document Editor Notes Tab (Private Notes) ─────────────

function NotionNotesTab({
  projectId,
  currentUser,
  entries,
  onCreated,
}: {
  projectId: string;
  currentUser: User;
  entries: Entry[];
  onCreated: (entry: Entry) => void;
}) {
  return (
    <div className="space-y-6">
      {/* Notion Private Callout Banner */}
      <div className="p-3.5 rounded-[var(--radius-lg)] border banner-info flex items-start gap-3 text-[12px] leading-relaxed shadow-xs">
        <Lock className="w-4 h-4 text-[var(--semantic-info-icon)] shrink-0 mt-0.5" />
        <div className="text-inherit">
          <strong className="font-semibold text-inherit">Private Notion Page:</strong> All
          notes captured here are completely private to your account. To broadcast
          to the whole project team, use the <strong className="text-inherit">Updates</strong> tab.
        </div>
      </div>

      {/* Notion Block Canvas Note Creation Area */}
      <EntryComposerCard
        projectId={projectId}
        type="note"
        currentUser={currentUser}
        onCreated={onCreated}
        defaultVisibility="private"
        lockVisibility={true}
      />

      {/* Existing Notes List */}
      {entries.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6 text-[var(--text-tertiary)]" />}
          title="No notes yet"
          description="Your personal thoughts and draft plans for this project will appear here."
        />
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <NotionDocumentCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Notion Updates Tab ───────────────────────────────────────────

function UpdatesTab({
  projectId,
  currentUser,
  entries,
  onCreated,
}: {
  projectId: string;
  currentUser: User;
  entries: Entry[];
  onCreated: (entry: Entry) => void;
}) {
  return (
    <div className="space-y-6">
      <EntryComposerCard
        projectId={projectId}
        type="update"
        currentUser={currentUser}
        onCreated={onCreated}
        defaultVisibility="project"
      />

      {entries.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="w-6 h-6 text-[var(--text-tertiary)]" />}
          title="No updates yet"
          description="Shared project status updates and milestone announcements will appear here."
        />
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <NotionDocumentCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Notion Research Tab ──────────────────────────────────────────

function ResearchTab({
  projectId,
  currentUser,
  entries,
  onCreated,
}: {
  projectId: string;
  currentUser: User;
  entries: Entry[];
  onCreated: (entry: Entry) => void;
}) {
  return (
    <div className="space-y-6">
      <EntryComposerCard
        projectId={projectId}
        type="research"
        currentUser={currentUser}
        onCreated={onCreated}
        defaultVisibility="project"
      />

      {entries.length === 0 ? (
        <EmptyState
          icon={<FlaskConical className="w-6 h-6 text-[var(--text-tertiary)]" />}
          title="No research yet"
          description="User studies, benchmarks, and technical investigations will appear here."
        />
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <NotionDocumentCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Notion Decisions Tab ─────────────────────────────────────────

function DecisionsTab({
  projectId,
  currentUser,
  entries,
  onCreated,
}: {
  projectId: string;
  currentUser: User;
  entries: Entry[];
  onCreated: (entry: Entry) => void;
}) {
  return (
    <div className="space-y-6">
      <EntryComposerCard
        projectId={projectId}
        type="decision"
        currentUser={currentUser}
        onCreated={onCreated}
        defaultVisibility="project"
      />

      {entries.length === 0 ? (
        <EmptyState
          icon={<Target className="w-6 h-6 text-[var(--text-tertiary)]" />}
          title="No decisions recorded"
          description="Architecture decisions and trade-offs will appear here."
        />
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <NotionDocumentCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Notion Metrics Tab ───────────────────────────────────────────

function MetricsTab({ metrics }: { metrics: Metric[] }) {
  if (metrics.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="w-6 h-6 text-[var(--text-tertiary)]" />}
        title="No metrics configured"
        description="Key performance indicators will appear here once connected."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="p-3.5 rounded-[var(--radius-lg)] bg-[var(--bg-hover)]/50 border border-[var(--border-subtle)] text-[12px] text-[var(--text-secondary)] leading-relaxed">
        <strong>Metric Transparency:</strong> Data is validated upstream.
        When metrics are unavailable, they are displayed as &ldquo;Unavailable&rdquo;
        rather than zero or assumed.
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {metrics.map((metric) => (
          <NotionMetricPropertyCard key={metric.id} metric={metric} />
        ))}
      </div>
    </div>
  );
}

// ─── Notion History Tab ───────────────────────────────────────────

function HistoryTab({ activity }: { activity: ActivityEvent[] }) {
  if (activity.length === 0) {
    return (
      <EmptyState
        icon={<Clock className="w-6 h-6 text-[var(--text-tertiary)]" />}
        title="No history yet"
        description="A timeline of events for this project will appear here."
      />
    );
  }

  return (
    <div className="border border-[var(--border-subtle)] rounded-[var(--radius-md)] divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]/30 overflow-hidden">
      {activity.map((event) => (
        <div
          key={event.id}
          className="p-3 flex items-start justify-between gap-4 text-[12px] hover:bg-[var(--bg-hover)] transition-colors"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="text-[var(--text-tertiary)] mt-0.5">·</span>
            <div className="min-w-0">
              <p className="text-[var(--text-secondary)] leading-snug">
                {event.actor && (
                  <span className="font-semibold text-[var(--text-primary)]">
                    {event.actor.name}{" "}
                  </span>
                )}
                {event.eventType.replace(/_/g, " ")}
              </p>
              {(event.metadata?.title as string | undefined) && (
                <p className="text-[11px] text-[var(--text-tertiary)] truncate mt-0.5">
                  {String(event.metadata.title)}
                </p>
              )}
            </div>
          </div>
          <span className="text-[11px] text-[var(--text-tertiary)] shrink-0">
            {relativeTime(event.timestamp)}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Notion Document Card ─────────────────────────────────────────

function NotionDocumentCard({ entry }: { entry: Entry }) {
  return (
    <div className="p-4 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 hover:border-[var(--border-default)] transition-colors space-y-2">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[14px] font-semibold text-[var(--text-primary)] tracking-tight">
          {entry.title}
        </h3>
        <VisibilityIndicator visibility={entry.visibility} />
      </div>

      <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
        {entry.content}
      </p>

      <div className="flex items-center gap-3 text-[11px] text-[var(--text-tertiary)] pt-1">
        {entry.author && (
          <div className="flex items-center gap-1.5">
            <Avatar name={entry.author.name} size="xs" />
            <span>{entry.author.name}</span>
          </div>
        )}
        {entry.publishedAt && (
          <>
            <span>·</span>
            <span>{relativeTime(entry.publishedAt)}</span>
          </>
        )}
        {entry.versionCount > 1 && (
          <>
            <span>·</span>
            <span>v{entry.versionCount}</span>
          </>
        )}
      </div>
    </div>
  );
}
