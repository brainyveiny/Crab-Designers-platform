"use client";

import { useState, useTransition } from "react";
import {
  Button,
  EmptyState,
} from "@/components/ui/primitives";
import {
  GitBranch,
  GitCommit,
  GitPullRequest,
  ShieldCheck,
  Plus,
  Plug,
  Clock,
  ExternalLink,
  X,
  CheckCircle2,
  AlertCircle,
  FolderKanban,
  RefreshCw,
  FileCode,
  User as UserIcon,
  ChevronDown,
  ChevronUp,
  Layers,
  ArrowRight,
  Database,
  Calendar,
} from "lucide-react";
import { createRepositoryMappingAction } from "@/app/integrations/actions";
import {
  getRepositoryCommitsAction,
  triggerRepositoryBackfillAction,
  triggerRepositoryReconcileAction,
} from "@/app/engineering/actions";
import { relativeTime } from "@/lib/utils";
import type { GithubRepositoryMapping, EngineeringEvent } from "@/lib/server/engineering";
import type { PaginatedCommitsResult } from "@/lib/server/github-commits";
import type { Venture, Project, GithubCommit } from "@/types";

interface EngineeringClientProps {
  mappings: GithubRepositoryMapping[];
  events: EngineeringEvent[];
  ventures: Venture[];
  projects?: Project[];
  defaultMappingId?: string | null;
  initialCommits?: PaginatedCommitsResult | null;
  hasWebhookSecret: boolean;
  canManage: boolean;
}

export function EngineeringClient({
  mappings,
  events,
  ventures,
  projects = [],
  defaultMappingId,
  initialCommits,
  hasWebhookSecret,
  canManage,
}: EngineeringClientProps) {
  const [localMappings, setLocalMappings] = useState<GithubRepositoryMapping[]>(mappings);
  const [activeMappingId, setActiveMappingId] = useState<string | null>(
    defaultMappingId || (mappings.length > 0 ? mappings[0].id : null)
  );

  // Commits state for active mapping
  const [commits, setCommits] = useState<GithubCommit[]>(
    initialCommits && defaultMappingId === (mappings.find((m) => m.id === defaultMappingId)?.id)
      ? initialCommits.commits
      : []
  );
  const [commitsTotal, setCommitsTotal] = useState<number>(initialCommits?.totalCount || 0);
  const [commitsPage, setCommitsPage] = useState<number>(1);
  const [hasMoreCommits, setHasMoreCommits] = useState<boolean>(initialCommits?.hasMore || false);
  const [isLoadingCommits, setIsLoadingCommits] = useState<boolean>(false);
  const [expandedCommitShas, setExpandedCommitShas] = useState<Set<string>>(new Set());

  // UI modal and actions state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isBackfilling, setIsBackfilling] = useState<boolean>(false);
  const [isPending, startTransition] = useTransition();

  const activeMapping = localMappings.find((m) => m.id === activeMappingId) || null;
  const activeProject = activeMapping?.projectId
    ? projects.find((p) => p.id === activeMapping.projectId)
    : null;
  const activeVenture = activeMapping?.ventureId
    ? ventures.find((v) => v.id === activeMapping.ventureId)
    : null;

  async function handleSelectMapping(mappingId: string) {
    if (mappingId === activeMappingId) return;
    setActiveMappingId(mappingId);
    setIsLoadingCommits(true);
    setCommits([]);
    setCommitsTotal(0);
    setHasMoreCommits(false);

    try {
      const res = await getRepositoryCommitsAction({
        mappingId,
        page: 1,
        pageSize: 20,
      });

      if (res.success && res.data) {
        setCommits(res.data.commits);
        setCommitsTotal(res.data.totalCount);
        setCommitsPage(1);
        setHasMoreCommits(res.data.hasMore);
      }
    } catch {
      setCommits([]);
      setCommitsTotal(0);
      setHasMoreCommits(false);
    } finally {
      setIsLoadingCommits(false);
    }
  }

  // Load more commits (pagination)
  async function handleLoadMoreCommits() {
    if (!activeMappingId || !hasMoreCommits || isLoadingCommits) return;

    const nextPage = commitsPage + 1;
    setIsLoadingCommits(true);
    try {
      const res = await getRepositoryCommitsAction({
        mappingId: activeMappingId,
        page: nextPage,
        pageSize: 20,
      });

      if (res.success && res.data) {
        setCommits((prev) => [...prev, ...res.data!.commits]);
        setCommitsPage(nextPage);
        setHasMoreCommits(res.data.hasMore);
      }
    } catch {
      setFeedback({ type: "error", message: "Failed to load more commits." });
    } finally {
      setIsLoadingCommits(false);
    }
  }

  // Toggle commit expanded state for multi-line messages / changed files
  function toggleCommitExpanded(sha: string) {
    setExpandedCommitShas((prev) => {
      const next = new Set(prev);
      if (next.has(sha)) {
        next.delete(sha);
      } else {
        next.add(sha);
      }
      return next;
    });
  }

  // Trigger Reconcile for active mapping
  async function handleReconcileActiveMapping() {
    if (!activeMappingId || isSyncing) return;
    setIsSyncing(true);
    setFeedback(null);

    try {
      const res = await triggerRepositoryReconcileAction({ mappingId: activeMappingId });
      if (res.success && res.data) {
        setFeedback({
          type: "success",
          message: `Reconciliation completed in ${res.data.latencyMs}ms. Recovered ${res.data.commitsRecovered} commits.`,
        });

        // Refresh commits list
        const commitsRes = await getRepositoryCommitsAction({
          mappingId: activeMappingId,
          page: 1,
          pageSize: 20,
        });
        if (commitsRes.success && commitsRes.data) {
          setCommits(commitsRes.data.commits);
          setCommitsTotal(commitsRes.data.totalCount);
          setCommitsPage(1);
          setHasMoreCommits(commitsRes.data.hasMore);
        }

        // Update local mapping sync time
        setLocalMappings((prev) =>
          prev.map((m) =>
            m.id === activeMappingId
              ? {
                  ...m,
                  lastSuccessfulSyncAt: new Date().toISOString(),
                  syncStatus: "healthy",
                  lastKnownCommitSha: res.data?.latestSha || m.lastKnownCommitSha,
                }
              : m
          )
        );
      } else {
        setFeedback({
          type: "error",
          message: res.error || "Reconciliation failed.",
        });
      }
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Reconciliation failed unexpectedly.",
      });
    } finally {
      setIsSyncing(false);
    }
  }

  // Trigger Backfill for active mapping
  async function handleBackfillActiveMapping() {
    if (!activeMappingId || isBackfilling) return;
    setIsBackfilling(true);
    setFeedback(null);

    try {
      const res = await triggerRepositoryBackfillAction({ mappingId: activeMappingId, maxPages: 5 });
      if (res.success && res.data) {
        setFeedback({
          type: "success",
          message: `Backfill completed: ${res.data.commitsStored} commits stored (${res.data.duplicatesSkipped} duplicates skipped across ${res.data.pagesFetched} pages).`,
        });

        // Refresh commits
        const commitsRes = await getRepositoryCommitsAction({
          mappingId: activeMappingId,
          page: 1,
          pageSize: 20,
        });
        if (commitsRes.success && commitsRes.data) {
          setCommits(commitsRes.data.commits);
          setCommitsTotal(commitsRes.data.totalCount);
          setCommitsPage(1);
          setHasMoreCommits(commitsRes.data.hasMore);
        }
      } else {
        setFeedback({
          type: "error",
          message: res.error || "Backfill failed.",
        });
      }
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Backfill failed unexpectedly.",
      });
    } finally {
      setIsBackfilling(false);
    }
  }

  // Add Repository Mapping
  async function handleAddMapping(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    const ventureId = formData.get("ventureId")?.toString();
    const repositoryOwner = formData.get("repositoryOwner")?.toString().trim();
    const repositoryName = formData.get("repositoryName")?.toString().trim();
    const autoCloseMilestones = formData.get("autoCloseMilestones") === "on";

    if (!ventureId || !repositoryOwner || !repositoryName) {
      setFeedback({ type: "error", message: "Venture, repository owner, and repository name are required." });
      return;
    }

    startTransition(async () => {
      const res = await createRepositoryMappingAction({
        ventureId,
        repositoryOwner,
        repositoryName,
        autoCloseMilestones,
      });

      if (res.success && res.data) {
        const newMapping = res.data as GithubRepositoryMapping;
        setLocalMappings((prev) => [newMapping, ...prev]);
        handleSelectMapping(newMapping.id);
        setIsAddOpen(false);
        setFeedback({
          type: "success",
          message: `Repository '${repositoryOwner}/${repositoryName}' mapped to venture successfully.`,
        });
      } else {
        setFeedback({ type: "error", message: res.error || "Failed to create mapping." });
      }
    });
  }

  // Determine overall integration status
  let integrationStatus: "not_configured" | "awaiting_mapping" | "awaiting_events" | "connected" = "not_configured";
  if (!hasWebhookSecret) {
    integrationStatus = "not_configured";
  } else if (localMappings.length === 0) {
    integrationStatus = "awaiting_mapping";
  } else if (events.length === 0 && commitsTotal === 0) {
    integrationStatus = "awaiting_events";
  } else {
    integrationStatus = "connected";
  }

  return (
    <div className="space-y-8">
      {/* Feedback Alert */}
      {feedback && (
        <div
          role="alert"
          className={`p-3.5 rounded-[var(--radius-md)] text-[12.5px] flex items-center justify-between border ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
              : feedback.type === "info"
              ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
              : "bg-red-500/10 border-red-500/20 text-red-400"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Integration Status Provenance Banner */}
      <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Plug className="w-4 h-4 text-[var(--brand)]" />
            <span className="text-[11px] font-mono uppercase font-semibold text-[var(--text-secondary)]">
              GitHub Integration Status:
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold border ${
                integrationStatus === "connected"
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  : integrationStatus === "awaiting_events"
                  ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
                  : "bg-amber-500/10 text-amber-400 border-amber-500/20"
              }`}
            >
              {integrationStatus === "connected"
                ? "Active & Synchronized"
                : integrationStatus === "awaiting_events"
                ? "Configured — Awaiting Activity"
                : integrationStatus === "awaiting_mapping"
                ? "Secret Active — Awaiting Repo Mapping"
                : "Secret Not Configured"}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[var(--text-tertiary)] font-mono">
            <span>Repositories: {localMappings.length}</span>
            <span>·</span>
            <span>Persisted Commits: {localMappings.reduce((acc, m) => acc + (m.totalCommitsCount || 0), 0)}</span>
          </div>
        </div>

        <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
          {integrationStatus === "connected"
            ? "Verifiable engineering traceability is actively ingested via authenticated read-only GitHub API synchronization and cryptographically verified HMAC-SHA256 webhooks."
            : integrationStatus === "awaiting_events"
            ? `Mapped to ${localMappings.length} repositories. Ready for ongoing webhook deliveries and scheduled reconciliation.`
            : integrationStatus === "awaiting_mapping"
            ? "GITHUB_WEBHOOK_SECRET is active on the server. Map an organization venture to a repository to begin listening."
            : "To activate live engineering evidence, configure GITHUB_WEBHOOK_SECRET in environment settings."}
        </p>
      </div>

      {/* ─── SECTION 1: Authorized Repository Mappings List ───────────────── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3 flex-wrap gap-2">
          <div>
            <h3 className="text-[18px] font-bold text-[var(--text-primary)]">
              Authorized Repositories ({localMappings.length})
            </h3>
            <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
              Click any repository below to inspect historical commits, sync health, and trigger safe reconciliation.
            </p>
          </div>

          {canManage && (
            <Button
              variant="brand"
              size="md"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setIsAddOpen(true)}
            >
              Map Repository
            </Button>
          )}
        </div>

        {localMappings.length === 0 ? (
          <EmptyState
            icon={<GitBranch className="w-8 h-8 text-[var(--text-tertiary)]" />}
            title="No Repositories Mapped"
            description="Authorize a GitHub repository to associate software commits, pull requests, and releases with a Crab venture."
            action={
              canManage ? (
                <Button variant="secondary" size="sm" onClick={() => setIsAddOpen(true)}>
                  Map First Repository
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {localMappings.map((m) => {
              const venture = ventures.find((v) => v.id === m.ventureId);
              const project = m.projectId ? projects.find((p) => p.id === m.projectId) : null;
              const isSelected = m.id === activeMappingId;
              const commitCount = m.totalCommitsCount ?? 0;

              return (
                <div
                  key={m.id}
                  onClick={() => handleSelectMapping(m.id)}
                  className={`cursor-pointer rounded-[var(--radius-lg)] p-4 transition-all border text-left space-y-3.5 ${
                    isSelected
                      ? "bg-[var(--bg-surface-elevated)] border-[var(--brand)] shadow-lg ring-1 ring-[var(--brand)]"
                      : "bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  {/* Repo Title & Sync Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <GitBranch className="w-4 h-4 text-[var(--brand)] shrink-0" />
                        <span className="text-[14px] font-bold text-[var(--text-primary)] font-mono truncate">
                          {m.repositoryOwner}/{m.repositoryName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] mt-1">
                        <FolderKanban className="w-3 h-3 text-[var(--text-tertiary)] shrink-0" />
                        <span>Project: </span>
                        <strong className="text-[var(--text-primary)] truncate">
                          {project ? project.name : "Unassigned"}
                        </strong>
                        <span>·</span>
                        <span className="text-[var(--text-tertiary)] truncate">
                          {venture ? venture.name : "Venture"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold border ${
                          m.syncStatus === "healthy"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : m.syncStatus === "syncing"
                            ? "bg-blue-500/10 text-blue-400 border-blue-500/20 animate-pulse"
                            : m.syncStatus === "error"
                            ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                            : "bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border-[var(--border-subtle)]"
                        }`}
                      >
                        {m.syncStatus || "idle"}
                      </span>
                    </div>
                  </div>

                  {/* Latest Commit Snippet */}
                  <div className="rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] p-2.5 border border-[var(--border-subtle)] space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[var(--text-tertiary)] flex items-center gap-1">
                        <GitCommit className="w-3 h-3 text-[var(--brand)]" />
                        <span>Latest Commit</span>
                      </span>
                      {m.lastKnownCommitSha ? (
                        <a
                          href={`https://github.com/${encodeURIComponent(m.repositoryOwner)}/${encodeURIComponent(
                            m.repositoryName
                          )}/commit/${m.lastKnownCommitSha}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="font-mono text-[10.5px] text-[var(--brand)] hover:underline inline-flex items-center gap-0.5"
                        >
                          <span>{m.lastKnownCommitSha.slice(0, 7)}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ) : (
                        <span className="text-[var(--text-placeholder)] font-mono text-[10.5px]">None</span>
                      )}
                    </div>

                    <p className="text-[12px] text-[var(--text-primary)] line-clamp-2 leading-snug">
                      {m.lastKnownCommitMessage || "No commit message recorded yet"}
                    </p>

                    {m.lastKnownCommitAuthor && (
                      <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--text-tertiary)]">
                        <UserIcon className="w-3 h-3 text-[var(--text-placeholder)]" />
                        <span>Author: {m.lastKnownCommitAuthor}</span>
                      </div>
                    )}
                  </div>

                  {/* Timestamps: Activity vs Sync Watermark */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-[var(--border-subtle)]">
                    <div>
                      <span className="text-[var(--text-tertiary)] block text-[10px] uppercase font-mono">
                        GitHub Activity
                      </span>
                      <span className="text-[var(--text-secondary)]" suppressHydrationWarning>
                        {m.lastKnownCommitAt ? relativeTime(m.lastKnownCommitAt) : "Never"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[var(--text-tertiary)] block text-[10px] uppercase font-mono">
                        Last Platform Sync
                      </span>
                      <span className="text-[var(--text-secondary)]" suppressHydrationWarning>
                        {m.lastSuccessfulSyncAt ? relativeTime(m.lastSuccessfulSyncAt) : "Never"}
                      </span>
                    </div>
                  </div>

                  {/* Footer status */}
                  <div className="flex items-center justify-between text-[11px] pt-1 text-[var(--text-tertiary)]">
                    <span className="font-mono font-medium">
                      {commitCount > 0 ? `${commitCount} historical commits` : "0 commits persisted"}
                    </span>
                    <span className="text-[var(--brand)] font-semibold inline-flex items-center gap-1 text-[11.5px]">
                      {isSelected ? "Active View" : "Select View"}
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ─── SECTION 2: Dedicated Repository Commit History Detail ───────── */}
      {activeMapping && (
        <section className="space-y-4 pt-4 border-t border-[var(--border-subtle)]">
          <div className="p-5 rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-sm space-y-4">
            {/* Header: Repo Meta & Action Buttons */}
            <div className="flex items-start justify-between gap-4 flex-wrap border-b border-[var(--border-subtle)] pb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[18px] font-bold text-[var(--text-primary)] font-mono">
                    {activeMapping.repositoryOwner}/{activeMapping.repositoryName}
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {activeMapping.status}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono text-[var(--text-secondary)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)]">
                    {commitsTotal} persisted commits
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[12px] text-[var(--text-secondary)] mt-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <FolderKanban className="w-3.5 h-3.5 text-[var(--brand)]" />
                    <span>Project: </span>
                    <strong className="text-[var(--text-primary)]">
                      {activeProject ? activeProject.name : "Unassigned"}
                    </strong>
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                    <span>Venture: </span>
                    <strong className="text-[var(--text-primary)]">
                      {activeVenture ? activeVenture.name : activeMapping.ventureId}
                    </strong>
                  </span>
                  <span>·</span>
                  <a
                    href={`https://github.com/${encodeURIComponent(activeMapping.repositoryOwner)}/${encodeURIComponent(
                      activeMapping.repositoryName
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--brand)] hover:underline inline-flex items-center gap-1 text-[11.5px] font-medium"
                  >
                    <span>View on GitHub</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Action Buttons: Reconcile & Backfill */}
              {canManage && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin text-[var(--brand)]" : ""}`} />}
                    onClick={handleReconcileActiveMapping}
                    disabled={isSyncing || isBackfilling}
                  >
                    {isSyncing ? "Reconciling..." : "Reconcile Now"}
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Database className={`w-3.5 h-3.5 ${isBackfilling ? "animate-spin text-[var(--brand)]" : ""}`} />}
                    onClick={handleBackfillActiveMapping}
                    disabled={isSyncing || isBackfilling}
                  >
                    {isBackfilling ? "Backfilling..." : "Backfill Commits"}
                  </Button>
                </div>
              )}
            </div>

            {/* Commits Timeline */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[13px] text-[var(--text-secondary)] font-medium">
                <span>Verified Historical Commits</span>
                <span className="text-[11px] font-mono text-[var(--text-tertiary)]">
                  Showing {commits.length} of {commitsTotal} commits
                </span>
              </div>

              {isLoadingCommits && commits.length === 0 ? (
                <div className="p-8 text-center space-y-2 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)]">
                  <RefreshCw className="w-6 h-6 text-[var(--brand)] animate-spin mx-auto" />
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Loading verified historical commits from database...
                  </p>
                </div>
              ) : commits.length === 0 ? (
                <div className="p-8 text-center space-y-2 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)]">
                  <Clock className="w-6 h-6 text-[var(--text-tertiary)] mx-auto" />
                  <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
                    No Commits Persisted Yet
                  </h4>
                  <p className="text-[12px] text-[var(--text-secondary)] max-w-md mx-auto">
                    This repository has no recorded commits in the local database. Click &ldquo;Backfill Commits&rdquo; or &ldquo;Reconcile Now&rdquo; to query historical commits from GitHub.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-nested)] overflow-hidden">
                  {commits.map((commit) => {
                    const isExpanded = expandedCommitShas.has(commit.sha);
                    const hasDetails = (commit.changedFiles && commit.changedFiles.length > 0) || commit.message.includes("\n");
                    const messageLines = commit.message.split("\n");
                    const title = messageLines[0];
                    const body = messageLines.slice(1).join("\n").trim();

                    return (
                      <div
                        key={commit.id || commit.sha}
                        className="p-3.5 hover:bg-[var(--bg-surface)] transition-colors space-y-2"
                      >
                        {/* Top Row: Title, SHA, Link, Additions/Deletions */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[13px] font-semibold text-[var(--text-primary)] break-words">
                                {title}
                              </span>
                              {commit.additions > 0 || commit.deletions > 0 ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-base)] border border-[var(--border-subtle)]">
                                  <span className="text-emerald-400">+{commit.additions}</span>
                                  <span className="text-rose-400">-{commit.deletions}</span>
                                </span>
                              ) : null}
                            </div>

                            {/* Author, Committer, and Timestamps */}
                            <div className="flex items-center gap-2 text-[11px] text-[var(--text-tertiary)] flex-wrap">
                              <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                                <UserIcon className="w-3 h-3 text-[var(--text-placeholder)]" />
                                <span>{commit.authorName || commit.authorLogin || "Unknown author"}</span>
                              </span>

                              {commit.committerName && commit.committerName !== commit.authorName && (
                                <>
                                  <span>·</span>
                                  <span>Committer: {commit.committerName}</span>
                                </>
                              )}

                              <span>·</span>
                              <span className="inline-flex items-center gap-1" title={`Authored: ${commit.authoredAt}`}>
                                <Calendar className="w-3 h-3 text-[var(--text-placeholder)]" />
                                <span>Authored: {relativeTime(commit.authoredAt)}</span>
                              </span>

                              {commit.committedAt && commit.committedAt !== commit.authoredAt && (
                                <>
                                  <span>·</span>
                                  <span title={`Committed: ${commit.committedAt}`}>
                                    Committed: {relativeTime(commit.committedAt)}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* SHA Badge with direct GitHub Link */}
                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={
                                commit.htmlUrl ||
                                `https://github.com/${encodeURIComponent(activeMapping.repositoryOwner)}/${encodeURIComponent(
                                  activeMapping.repositoryName
                                )}/commit/${commit.sha}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-[11px] text-[var(--brand)] hover:underline bg-[var(--bg-base)] px-2 py-1 rounded border border-[var(--border-subtle)] inline-flex items-center gap-1"
                            >
                              <span>{commit.sha.slice(0, 7)}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>

                            {hasDetails && (
                              <button
                                type="button"
                                onClick={() => toggleCommitExpanded(commit.sha)}
                                className="p-1 rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                                title={isExpanded ? "Collapse commit details" : "Expand commit details"}
                              >
                                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Expanded details: Multi-line body & Changed files */}
                        {isExpanded && (
                          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2 text-[12px]">
                            {body && (
                              <pre className="font-mono text-[11px] text-[var(--text-secondary)] bg-[var(--bg-base)] p-2.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] whitespace-pre-wrap">
                                {body}
                              </pre>
                            )}

                            {commit.changedFiles && commit.changedFiles.length > 0 && (
                              <div className="space-y-1">
                                <span className="text-[10.5px] font-mono text-[var(--text-tertiary)] uppercase block">
                                  Changed Files ({commit.changedFiles.length}):
                                </span>
                                <div className="space-y-0.5 max-h-40 overflow-y-auto">
                                  {commit.changedFiles.map((file, idx) => (
                                    <div
                                      key={idx}
                                      className="font-mono text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5"
                                    >
                                      <FileCode className="w-3 h-3 text-[var(--brand)] shrink-0" />
                                      <span className="truncate">{file}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pagination Controls */}
              {commitsTotal > commits.length && (
                <div className="pt-2 text-center">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleLoadMoreCommits}
                    disabled={isLoadingCommits || !hasMoreCommits}
                    loading={isLoadingCommits}
                  >
                    {hasMoreCommits ? `Load More Commits (${commitsTotal - commits.length} remaining)` : "All Commits Loaded"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ─── SECTION 3: Verified Engineering Evidence (Webhooks) ──────────── */}
      <section className="space-y-4">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
            Verified Webhook Events ({events.length})
          </h3>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
            Non-repudiable events ingested via verified HMAC signatures. Only commits referencing validated work items link to milestones.
          </p>
        </div>

        {events.length === 0 ? (
          <div className="p-6 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-center space-y-2">
            <Clock className="w-6 h-6 text-[var(--text-tertiary)] mx-auto" />
            <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
              Zero Ingested Events
            </h4>
            <p className="text-[12px] text-[var(--text-secondary)] max-w-md mx-auto">
              Once your mapped repository fires GitHub webhooks, verified commits, pull requests, and releases will appear here in chronological order.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] bg-[var(--bg-surface)] overflow-hidden">
            {events.map((ev) => (
              <div key={ev.id} className="p-3.5 flex items-start justify-between gap-4 hover:bg-[var(--bg-hover)] transition-colors">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="mt-0.5 text-[var(--text-tertiary)] shrink-0">
                    {ev.eventType === "push" ? (
                      <GitCommit className="w-4 h-4 text-[var(--brand)]" />
                    ) : ev.eventType === "pull_request" ? (
                      <GitPullRequest className="w-4 h-4 text-purple-400" />
                    ) : (
                      <GitBranch className="w-4 h-4 text-blue-400" />
                    )}
                  </span>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[12px] font-semibold text-[var(--text-primary)] truncate">
                        {ev.referenceTitle || ev.eventType}
                      </span>
                      {ev.workItemCode && (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          {ev.workItemCode}
                        </span>
                      )}
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-mono uppercase bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]">
                        {ev.eventType}.{ev.action}
                      </span>
                    </div>

                    <div className="text-[11px] text-[var(--text-tertiary)] flex items-center gap-2 flex-wrap">
                      <span>Sender: {ev.senderLogin}</span>
                      <span>·</span>
                      <span suppressHydrationWarning>{relativeTime(ev.createdAt)}</span>
                      {ev.referenceUrl && (
                        <>
                          <span>·</span>
                          <a
                            href={ev.referenceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[var(--brand)] hover:underline inline-flex items-center gap-0.5"
                          >
                            <span>GitHub</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-emerald-400 font-mono">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>HMAC Verified</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ─── Modal: Map Repository ─────────────────────────────────── */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-[var(--radius-lg)] bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] p-6 shadow-2xl space-y-5 animate-in fade-in-50 zoom-in-95">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[var(--brand)]" />
                <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Map GitHub Repository
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddMapping} className="space-y-4 text-[12px]">
              <div>
                <label className="block text-[var(--text-secondary)] font-medium mb-1">
                  Target Venture *
                </label>
                <select
                  name="ventureId"
                  required
                  className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                >
                  <option value="">Select a venture...</option>
                  {ventures.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.origin})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Repo Owner *
                  </label>
                  <input
                    name="repositoryOwner"
                    required
                    placeholder="e.g. brainyveiny"
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>

                <div>
                  <label className="block text-[var(--text-secondary)] font-medium mb-1">
                    Repo Name *
                  </label>
                  <input
                    name="repositoryName"
                    required
                    placeholder="e.g. seniors-platform"
                    className="w-full rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2 pt-1">
                <input
                  type="checkbox"
                  id="autoClose"
                  name="autoCloseMilestones"
                  className="mt-0.5 rounded border-[var(--border-subtle)]"
                />
                <label htmlFor="autoClose" className="text-[11.5px] text-[var(--text-secondary)] leading-snug">
                  <strong>Milestone Automation:</strong> Allow merged pull requests referencing work items (e.g. <code className="font-mono text-[10px]">WI-104</code>) to transition deliverables.
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsAddOpen(false)}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="brand" size="sm" loading={isPending} disabled={isPending}>
                  Create Mapping
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
