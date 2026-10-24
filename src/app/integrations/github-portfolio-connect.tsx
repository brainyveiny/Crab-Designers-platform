"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Card,
  Button,
} from "@/components/ui/primitives";
import {
  GitBranch,
  GitCommit,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Plus,
  ShieldCheck,
  Unlink,
  Lock,
  Globe,
  Sparkles,
} from "lucide-react";
import {
  connectGithubMockAction,
  disconnectGithubAction,
  importRepositoryAction,
  getGithubOAuthUrlAction,
} from "./actions";
import type { DiscoveredRepository, GithubAccountConnection, Venture } from "@/types";

interface GithubPortfolioConnectProps {
  connection: GithubAccountConnection | null;
  repositories: DiscoveredRepository[];
  ventures: Venture[];
}

export function GithubPortfolioConnect({
  connection,
  repositories: initialRepos,
  ventures,
}: GithubPortfolioConnectProps) {
  const router = useRouter();
  const [repositories, setRepositories] = useState(initialRepos);
  const [selectedVentureMap, setSelectedVentureMap] = useState<Record<number, string>>({});
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [importAllLoading, setImportAllLoading] = useState(false);
  const [connectUsername, setConnectUsername] = useState("");
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const isConnected = Boolean(connection && connection.status === "active");

  const handleConnect = async () => {
    setConnecting(true);
    setFeedback(null);
    try {
      const res = await connectGithubMockAction(connectUsername || "founder-crab");
      if (res.success) {
        setFeedback({ type: "success", message: res.message || "Connected to GitHub successfully." });
        setShowConnectModal(false);
        router.refresh();
      } else {
        setFeedback({ type: "error", message: res.error || "Failed to connect GitHub account." });
      }
    } finally {
      setConnecting(false);
    }
  };

  const handleLiveOAuthConnect = async () => {
    setConnecting(true);
    setFeedback(null);
    try {
      const res = await getGithubOAuthUrlAction();
      if (res.success && res.data?.url) {
        window.location.href = res.data.url;
      } else {
        setFeedback({ type: "error", message: res.error || "Failed to initialize GitHub OAuth." });
        setConnecting(false);
      }
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to initialize OAuth.",
      });
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm("Are you sure you want to disconnect GitHub? Existing imported projects and evidence will be preserved.")) {
      return;
    }
    setDisconnecting(true);
    setFeedback(null);
    try {
      const res = await disconnectGithubAction();
      if (res.success) {
        setFeedback({ type: "success", message: res.message || "Disconnected GitHub account." });
        router.refresh();
      } else {
        setFeedback({ type: "error", message: res.error || "Failed to disconnect." });
      }
    } finally {
      setDisconnecting(false);
    }
  };

  const handleImportSingle = async (repo: DiscoveredRepository) => {
    if (!isConnected) {
      setShowConnectModal(true);
      return;
    }
    setImportingId(repo.id);
    setFeedback(null);
    try {
      const ventureId = selectedVentureMap[repo.id] || null;
      const res = await importRepositoryAction({
        githubRepoId: repo.id,
        repositoryOwner: repo.owner,
        repositoryName: repo.name,
        repositoryUrl: repo.url,
        defaultBranch: repo.defaultBranch,
        visibility: repo.isPrivate ? "private" : "public",
        description: repo.description || undefined,
        ventureId: ventureId || undefined,
      });

      if (res.success && res.data) {
        setFeedback({
          type: "success",
          message: res.message || `Imported ${repo.name} as an individual project.`,
        });
        setRepositories((prev) =>
          prev.map((r) =>
            r.id === repo.id
              ? { ...r, importedProjectId: res.data!.id, syncStatus: "connected" }
              : r
          )
        );
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          message: res.error || `Failed to import ${repo.name}.`,
        });
      }
    } finally {
      setImportingId(null);
    }
  };

  const handleImportAll = async () => {
    if (!isConnected) {
      setShowConnectModal(true);
      return;
    }
    const unimported = repositories.filter((r) => !r.importedProjectId);
    if (unimported.length === 0) return;

    setImportAllLoading(true);
    setFeedback(null);
    let successCount = 0;

    for (const repo of unimported) {
      try {
        const ventureId = selectedVentureMap[repo.id] || null;
        const res = await importRepositoryAction({
          githubRepoId: repo.id,
          repositoryOwner: repo.owner,
          repositoryName: repo.name,
          repositoryUrl: repo.url,
          defaultBranch: repo.defaultBranch,
          visibility: repo.isPrivate ? "private" : "public",
          description: repo.description || undefined,
          ventureId: ventureId || undefined,
        });
        if (res.success) {
          successCount++;
        }
      } catch {
        // Continue with next
      }
    }

    setImportAllLoading(false);
    setFeedback({
      type: "success",
      message: `Batch imported ${successCount} repositories as individual projects.`,
    });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* ─── Feedback Notification ─── */}
      {feedback && (
        <div
          className={cn(
            "p-3 rounded-[var(--radius-md)] text-[12.5px] flex items-center justify-between border",
            feedback.type === "success"
              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
              : "bg-rose-500/10 text-rose-300 border-rose-500/20"
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-[11px] underline opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ─── GitHub Account Status Card ─── */}
      <Card variant="default" padding="lg" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
              <GitBranch className="w-5 h-5 text-[var(--brand)]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                  GitHub Account Integration
                </h3>
                {isConnected ? (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Connected as @{connection?.githubUsername}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]">
                    Not Connected
                  </span>
                )}
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Import repositories as individual projects, extract README intelligence, and synchronize verifiable development evidence.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {isConnected ? (
              <Button
                variant="secondary"
                size="md"
                icon={<Unlink className="w-4 h-4" />}
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="text-rose-400 hover:text-rose-300 border-rose-500/20"
              >
                {disconnecting ? "Disconnecting..." : "Disconnect Account"}
              </Button>
            ) : (
              <Button
                variant="primary"
                size="md"
                icon={<Plus className="w-4 h-4" />}
                onClick={() => setShowConnectModal(true)}
              >
                Connect GitHub
              </Button>
            )}
          </div>
        </div>

        {/* Least-Privilege Security Notice */}
        <div className="p-3 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] flex items-start gap-2.5 text-[11.5px] text-[var(--text-tertiary)]">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-[var(--text-secondary)]">Least-Privilege Security Guarantee:</strong>{" "}
            We request read-only access to repository metadata and README contents. Tokens are encrypted server-side and excluded from client bundles.
            Importing a repository maps it to a project and never transfers intellectual property or equity.
          </p>
        </div>
      </Card>

      {/* ─── Discovered Repositories & Import Table ─── */}
      {repositories.length > 0 && (
        <Card variant="default" padding="lg" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-[17px] font-semibold text-[var(--text-primary)]">
                  Repository Portfolio Discovery
                </h4>
                <span className={cn(
                  "text-[10px] font-mono px-2 py-0.5 rounded-full border",
                  isConnected
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                )}>
                  {isConnected ? "Read-Only Connected" : "Target Profile: brainyveiny (Not Connected)"}
                </span>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
                Target profile: <code className="font-mono text-[12px] text-[var(--brand)]">https://github.com/brainyveiny</code>. Every imported repository creates an individual project with full README intelligence and engineering timeline tracking.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="md"
                icon={<Sparkles className="w-4 h-4 text-[var(--brand)]" />}
                onClick={handleImportAll}
                disabled={importAllLoading || repositories.every((r) => r.importedProjectId)}
              >
                {importAllLoading ? "Importing All..." : "Import All Repositories"}
              </Button>
            </div>
          </div>

          <div className="border border-[var(--border-subtle)] rounded-[var(--radius-md)] overflow-hidden">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-[var(--bg-surface-nested)] border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-tertiary)] uppercase font-mono">
                <tr>
                  <th className="px-4 py-2.5">Repository & Latest Verified Commit</th>
                  <th className="px-4 py-2.5">Sync Status</th>
                  <th className="px-4 py-2.5">Visibility</th>
                  <th className="px-4 py-2.5">Branch / PRs</th>
                  <th className="px-4 py-2.5">Venture Assignment</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
                {repositories.map((repo) => {
                  const isImported = Boolean(repo.importedProjectId);
                  const isImporting = importingId === repo.id;

                  return (
                    <tr key={repo.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-[13px] text-[var(--text-primary)]">
                              {repo.owner ? `${repo.owner}/${repo.name}` : repo.name}
                            </span>
                            {repo.isArchived && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                Archived
                              </span>
                            )}
                            <a
                              href={repo.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                              title="View on GitHub"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                          {repo.description && (
                            <p className="text-[11.5px] text-[var(--text-secondary)] line-clamp-1 max-w-md">
                              {repo.description}
                            </p>
                          )}
                          {repo.latestCommitSha && (
                            <div className="flex items-center gap-2 text-[11px] text-[var(--text-tertiary)] font-mono flex-wrap pt-0.5">
                              <span className="inline-flex items-center gap-1 text-[var(--brand)]">
                                <GitCommit className="w-3 h-3" />
                                {repo.latestCommitSha.slice(0, 7)}
                              </span>
                              <span className="text-[var(--text-secondary)] truncate max-w-xs">
                                {repo.latestCommitMessage || "Commit update"}
                              </span>
                              {repo.latestCommitAuthor && (
                                <span className="text-[var(--text-tertiary)]">
                                  by {repo.latestCommitAuthor}
                                </span>
                              )}
                              {repo.latestCommitDate && (
                                <span className="text-[var(--text-tertiary)] opacity-80">
                                  ({new Date(repo.latestCommitDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })})
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span className={cn(
                          "inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full border",
                          repo.syncStatus === "healthy"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : repo.syncStatus === "syncing"
                            ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
                            : repo.syncStatus === "stale"
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                            : "bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border-[var(--border-subtle)]"
                        )}>
                          <span className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            repo.syncStatus === "healthy" ? "bg-emerald-400" :
                            repo.syncStatus === "syncing" ? "bg-blue-400 animate-ping" :
                            repo.syncStatus === "stale" ? "bg-amber-400" : "bg-neutral-500"
                          )} />
                          {repo.syncStatus || (isImported ? "healthy" : "not_connected")}
                        </span>
                        {repo.latestCiStatus && (
                          <div className="text-[10px] text-[var(--text-tertiary)] font-mono mt-1">
                            CI: {repo.latestCiStatus}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--text-secondary)]">
                          {repo.isPrivate ? (
                            <>
                              <Lock className="w-3 h-3 text-amber-400" />
                              Private
                            </>
                          ) : (
                            <>
                              <Globe className="w-3 h-3 text-emerald-400" />
                              Public
                            </>
                          )}
                        </span>
                      </td>

                      <td className="px-4 py-3 font-mono text-[11px] text-[var(--text-secondary)]">
                        <div className="flex flex-col gap-0.5">
                          <span className="flex items-center gap-1">
                            <GitBranch className="w-3 h-3 text-[var(--text-tertiary)]" />
                            {repo.defaultBranch}
                          </span>
                          {typeof repo.openPrCount === "number" && (
                            <span className="text-[10px] text-[var(--text-tertiary)]">
                              {repo.openPrCount} open PR{repo.openPrCount === 1 ? "" : "s"}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        {isImported ? (
                          <span className="text-[11px] text-[var(--text-tertiary)] italic">Configured</span>
                        ) : (
                          <select
                            value={selectedVentureMap[repo.id] || ""}
                            onChange={(e) =>
                              setSelectedVentureMap((prev) => ({
                                ...prev,
                                [repo.id]: e.target.value,
                              }))
                            }
                            className="text-[11px] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] rounded px-2 py-1 text-[var(--text-primary)] focus:outline-none"
                          >
                            <option value="">Standalone Project</option>
                            {ventures.map((v) => (
                              <option key={v.id} value={v.id}>
                                Venture: {v.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        {isImported ? (
                          <Link
                            href={`/projects/${repo.importedProjectId}?tab=intelligence`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[var(--brand)] hover:bg-[var(--bg-hover)] transition-colors"
                          >
                            <span>View Intelligence</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isImporting}
                            onClick={() => handleImportSingle(repo)}
                          >
                            {isImporting ? "Importing..." : "Import as Project"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ─── Modal to Connect GitHub Account ─── */}
      {showConnectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <Card variant="elevated" padding="lg" className="w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                Connect GitHub Account
              </h3>
              <button
                onClick={() => setShowConnectModal(false)}
                className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                ✕
              </button>
            </div>

            <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
              Connect your GitHub account using least-privilege read permissions, or run a simulated staging connection for local development.
            </p>

            {/* Live OAuth Option */}
            <div className="p-3.5 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
                    Option A: Official GitHub OAuth (Production / Staging)
                  </h4>
                  <p className="text-[11.5px] text-[var(--text-tertiary)] mt-0.5">
                    Redirects to github.com with HMAC-signed CSRF protection to grant read-only access.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleLiveOAuthConnect}
                  disabled={connecting}
                  className="shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                  {connecting ? "Redirecting..." : "Launch GitHub OAuth"}
                </Button>
              </div>
            </div>

            {/* Simulated Staging Option */}
            <div className="p-3.5 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] space-y-3">
              <div>
                <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
                  Option B: Local / Offline Staging Simulation
                </h4>
                <p className="text-[11.5px] text-[var(--text-tertiary)] mt-0.5">
                  Test discovery and repository import pipelines locally without configuring OAuth credentials.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase font-mono">
                  GitHub Organization or Username
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={connectUsername}
                    onChange={(e) => setConnectUsername(e.target.value)}
                    placeholder="e.g. crab-inc or founder-username"
                    className="flex-1 px-3 py-1.5 rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[12.5px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)]"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleConnect}
                    disabled={connecting}
                  >
                    {connecting ? "Connecting..." : "Simulate Connection"}
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowConnectModal(false)}
                disabled={connecting}
              >
                Close
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
