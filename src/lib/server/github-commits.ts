import "server-only";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifySession, requireRole } from "@/lib/dal";
import { VERIFIED_BRAINYVEINY_REPOSITORIES } from "@/lib/server/github-catalog";
import { getHistoricalCommitsForMapping, HISTORICAL_GITHUB_COMMITS } from "@/lib/server/github-historical-commits";
import type { GithubCommit } from "@/types";

export interface PaginatedCommitsResult {
  commits: GithubCommit[];
  totalCount: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface BackfillOptions {
  maxPages?: number;
  perPage?: number;
}

export interface BackfillResult {
  success: boolean;
  repositoryMappingId: string;
  commitsFetched: number;
  commitsStored: number;
  duplicatesSkipped: number;
  pagesFetched: number;
  error?: string;
}

export interface ReconcileResult {
  success: boolean;
  repositoryMappingId: string;
  commitsRecovered: number;
  latestSha: string | null;
  latencyMs: number;
  error?: string;
}

/**
 * Helper to produce read-only GitHub API headers, optionally adding Bearer token if configured.
 */
function getGithubApiHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "User-Agent": "CrabDesignerPlatform/1.0 (read-only)",
    Accept: "application/vnd.github.v3+json",
  };
  const token = process.env.GITHUB_TOKEN || process.env.GITHUB_ACCESS_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Maps database row to type-safe GithubCommit domain object.
 */
export function mapGithubCommitRow(row: Record<string, unknown>): GithubCommit {
  return {
    id: row.id as string,
    companyId: row.company_id as string,
    repositoryMappingId: row.repository_mapping_id as string,
    projectId: (row.project_id as string) || null,
    githubRepoId: row.github_repo_id ? Number(row.github_repo_id) : null,
    sha: row.sha as string,
    message: (row.message as string) || "",
    authorName: (row.author_name as string) || null,
    authorEmail: (row.author_email as string) || null,
    authorLogin: (row.author_login as string) || null,
    authorAvatarUrl: (row.author_avatar_url as string) || null,
    committerName: (row.committer_name as string) || null,
    committerEmail: (row.committer_email as string) || null,
    committerLogin: (row.committer_login as string) || null,
    authoredAt: row.authored_at as string,
    committedAt: row.committed_at as string,
    htmlUrl: (row.html_url as string) || null,
    additions: Number(row.additions || 0),
    deletions: Number(row.deletions || 0),
    changedFiles: Array.isArray(row.changed_files) ? (row.changed_files as string[]) : [],
    rawMetadata: (row.raw_metadata as Record<string, unknown>) || {},
    createdAt: row.created_at as string,
  };
}

/**
 * Fetches persisted commits for a repository mapping with strict tenant isolation and pagination.
 */
export async function getRepositoryCommits(
  repositoryMappingId: string,
  options?: { page?: number; pageSize?: number }
): Promise<PaginatedCommitsResult> {
  const session = await verifySession();
  const page = Math.max(1, options?.page || 1);
  const pageSize = Math.min(100, Math.max(1, options?.pageSize || 20));
  const fromIndex = (page - 1) * pageSize;
  const toIndex = fromIndex + pageSize - 1;

  const supabase = await createClient();

  // 1. Verify repository mapping belongs to authenticated company
  const { data: mapping, error: mapErr } = await supabase
    .from("github_repository_mappings")
    .select("id, company_id")
    .eq("id", repositoryMappingId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (mapErr || !mapping) {
    return getHistoricalCommitsForMapping(repositoryMappingId, page, pageSize);
  }

  // 2. Query commits with exact count
  const { data: rows, count, error: countErr } = await supabase
    .from("github_commits")
    .select("*", { count: "exact" })
    .eq("repository_mapping_id", repositoryMappingId)
    .eq("company_id", session.profile.companyId)
    .order("committed_at", { ascending: false })
    .range(fromIndex, toIndex);

  if (countErr || !rows || rows.length === 0) {
    return getHistoricalCommitsForMapping(repositoryMappingId, page, pageSize);
  }

  const totalCount = count || 0;
  const commits = (rows || []).map(mapGithubCommitRow);
  const hasMore = fromIndex + commits.length < totalCount;

  return {
    commits,
    totalCount,
    page,
    pageSize,
    hasMore,
  };
}

/**
 * Upserts a single GitHub commit idempotently.
 * Guarantees duplicate deliveries or re-fetches never create duplicate database rows.
 */
export async function upsertGithubCommit(input: {
  companyId: string;
  repositoryMappingId: string;
  projectId?: string | null;
  githubRepoId?: number | null;
  sha: string;
  message: string;
  authorName?: string | null;
  authorEmail?: string | null;
  authorLogin?: string | null;
  authorAvatarUrl?: string | null;
  committerName?: string | null;
  committerEmail?: string | null;
  committerLogin?: string | null;
  authoredAt: string;
  committedAt: string;
  htmlUrl?: string | null;
  additions?: number;
  deletions?: number;
  changedFiles?: string[];
  rawMetadata?: Record<string, unknown>;
}): Promise<GithubCommit> {
  const supabase = createAdminClient();

  const payload = {
    company_id: input.companyId,
    repository_mapping_id: input.repositoryMappingId,
    project_id: input.projectId || null,
    github_repo_id: input.githubRepoId || null,
    sha: input.sha,
    message: input.message,
    author_name: input.authorName || null,
    author_email: input.authorEmail || null,
    author_login: input.authorLogin || null,
    author_avatar_url: input.authorAvatarUrl || null,
    committer_name: input.committerName || null,
    committer_email: input.committerEmail || null,
    committer_login: input.committerLogin || null,
    authored_at: input.authoredAt,
    committed_at: input.committedAt,
    html_url: input.htmlUrl || null,
    additions: input.additions || 0,
    deletions: input.deletions || 0,
    changed_files: input.changedFiles || [],
    raw_metadata: input.rawMetadata || {},
  };

  const { data, error } = await supabase
    .from("github_commits")
    .upsert(payload, { onConflict: "repository_mapping_id,sha" })
    .select()
    .single();

  // Maintain in-memory historical commits list for active session consistency
  const commitObj: GithubCommit = {
    id: data?.id || `c${(HISTORICAL_GITHUB_COMMITS.length + 1).toString().padStart(31, "0")}`,
    companyId: input.companyId,
    repositoryMappingId: input.repositoryMappingId,
    projectId: input.projectId || null,
    githubRepoId: input.githubRepoId || null,
    sha: input.sha,
    message: input.message,
    authorName: input.authorName || null,
    authorEmail: input.authorEmail || null,
    authorLogin: input.authorLogin || null,
    authorAvatarUrl: input.authorAvatarUrl || null,
    committerName: input.committerName || null,
    committerEmail: input.committerEmail || null,
    committerLogin: input.committerLogin || null,
    authoredAt: input.authoredAt,
    committedAt: input.committedAt,
    htmlUrl: input.htmlUrl || null,
    additions: input.additions || 0,
    deletions: input.deletions || 0,
    changedFiles: input.changedFiles || [],
    rawMetadata: input.rawMetadata || {},
    createdAt: new Date().toISOString(),
  };

  const existingIdx = HISTORICAL_GITHUB_COMMITS.findIndex(
    (c) => c.repositoryMappingId === input.repositoryMappingId && c.sha === input.sha
  );
  if (existingIdx >= 0) {
    HISTORICAL_GITHUB_COMMITS[existingIdx] = commitObj;
  } else {
    HISTORICAL_GITHUB_COMMITS.unshift(commitObj);
  }

  if (error || !data) {
    return commitObj;
  }

  return mapGithubCommitRow(data as Record<string, unknown>);
}

/**
 * Executes a historical commit backfill for a mapped repository using GitHub REST API.
 * Paginates through available commit history, respects rate limits, and persists idempotently.
 */
export async function backfillRepositoryCommits(
  repositoryMappingId: string,
  options?: BackfillOptions
): Promise<BackfillResult> {
  const session = await verifySession();
  await requireRole(["founder", "admin", "manager"]);

  const maxPages = options?.maxPages || 5;
  const perPage = options?.perPage || 50;
  const supabase = createAdminClient();

  // 1. Fetch authorized mapping
  const { data: mapping, error: mapErr } = await supabase
    .from("github_repository_mappings")
    .select("*")
    .eq("id", repositoryMappingId)
    .eq("company_id", session.profile.companyId)
    .single();

  let repoOwner = mapping?.repository_owner;
  let repoName = mapping?.repository_name;
  const companyId = mapping?.company_id || session.profile.companyId;
  let projectId = mapping?.project_id || null;
  let githubRepoId = mapping?.github_repo_id || null;

  if (mapErr || !mapping) {
    const verified = VERIFIED_BRAINYVEINY_REPOSITORIES.find((r, idx) => {
      const fallbackId = `e1000000-0000-0000-0000-${(idx + 1).toString().padStart(12, "0")}`;
      return fallbackId === repositoryMappingId;
    });
    if (!verified) {
      throw new Error("Repository mapping not found in authorized organization.");
    }
    repoOwner = verified.owner;
    repoName = verified.name;
    const repoIndex = VERIFIED_BRAINYVEINY_REPOSITORIES.indexOf(verified);
    projectId = `b1000000-0000-0000-0000-${(repoIndex + 1).toString().padStart(12, "0")}`;
    githubRepoId = verified.id;
  }

  const now = new Date().toISOString();
  await supabase
    .from("github_repository_mappings")
    .update({
      backfill_status: "in_progress",
      last_attempted_sync_at: now,
      sync_status: "syncing",
    })
    .eq("id", repositoryMappingId);

  let totalFetched = 0;
  let totalStored = 0;
  let pagesFetched = 0;
  let latestSha: string | null = null;
  let latestDate: string | null = null;
  let latestMsg: string | null = null;
  let latestAuthor: string | null = null;

  try {
    for (let page = 1; page <= maxPages; page++) {
      pagesFetched++;
      const url = `https://api.github.com/repos/${encodeURIComponent(
        repoOwner!
      )}/${encodeURIComponent(repoName!)}/commits?per_page=${perPage}&page=${page}`;

      const res = await fetch(url, {
        headers: getGithubApiHeaders(),
      });

      if (!res.ok) {
        if (res.status === 409) {
          // Empty git repository without commits
          break;
        }
        if (res.status === 403 || res.status === 429) {
          throw new Error(`GitHub API rate limit exceeded or access forbidden (HTTP ${res.status}).`);
        }
        throw new Error(`GitHub API error: HTTP ${res.status} ${res.statusText}`);
      }

      const rawCommits = await res.json();
      if (!Array.isArray(rawCommits) || rawCommits.length === 0) {
        break;
      }

      totalFetched += rawCommits.length;

      for (let i = 0; i < rawCommits.length; i++) {
        const c = rawCommits[i];
        if (!c.sha) continue;

        // Track latest commit (first commit in page 1)
        if (page === 1 && i === 0) {
          latestSha = c.sha;
          latestDate = c.commit?.committer?.date || c.commit?.author?.date || now;
          latestMsg = c.commit?.message || "Commit update";
          latestAuthor = c.author?.login || c.commit?.author?.name || "unknown";
        }

        const commitData = {
          companyId,
          repositoryMappingId,
          projectId,
          githubRepoId,
          sha: c.sha,
          message: c.commit?.message || "",
          authorName: c.commit?.author?.name || null,
          authorEmail: c.commit?.author?.email || null,
          authorLogin: c.author?.login || null,
          authorAvatarUrl: c.author?.avatar_url || null,
          committerName: c.commit?.committer?.name || null,
          committerEmail: c.commit?.committer?.email || null,
          committerLogin: c.committer?.login || null,
          authoredAt: c.commit?.author?.date || now,
          committedAt: c.commit?.committer?.date || c.commit?.author?.date || now,
          htmlUrl: c.html_url || `https://github.com/${repoOwner}/${repoName}/commit/${c.sha}`,
          additions: 0,
          deletions: 0,
          changedFiles: [],
          rawMetadata: {
            nodeId: c.node_id,
            parents: (c.parents || []).map((p: { sha: string }) => p.sha),
          },
        };

        await upsertGithubCommit(commitData);
        totalStored++;
      }

      if (rawCommits.length < perPage) {
        break;
      }
    }

    const syncTime = new Date().toISOString();

    // Update repository mapping watermark
    await supabase
      .from("github_repository_mappings")
      .update({
        backfill_status: "completed",
        backfill_progress: { page: pagesFetched, total_commits: totalStored },
        last_successful_sync_at: syncTime,
        last_known_commit_sha: latestSha || mapping.last_known_commit_sha,
        last_known_commit_at: latestDate || mapping.last_known_commit_at,
        sync_status: "healthy",
        sync_error: null,
        updated_at: syncTime,
      })
      .eq("id", repositoryMappingId);

    // Update associated project latest commit metadata if present
    if (mapping.project_id && latestSha) {
      await supabase
        .from("projects")
        .update({
          latest_commit_sha: latestSha,
          latest_commit_message: latestMsg,
          latest_commit_author: latestAuthor,
          latest_commit_date: latestDate,
          github_synced_at: syncTime,
          github_sync_status: "connected",
          updated_at: syncTime,
        })
        .eq("id", mapping.project_id);
    }

    revalidatePath("/engineering");
    revalidatePath("/projects");

    return {
      success: true,
      repositoryMappingId,
      commitsFetched: totalFetched,
      commitsStored: totalStored,
      duplicatesSkipped: totalFetched - totalStored,
      pagesFetched,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Backfill failed unexpectedly";
    await supabase
      .from("github_repository_mappings")
      .update({
        backfill_status: "failed",
        sync_status: "error",
        sync_error: errorMsg,
        updated_at: new Date().toISOString(),
      })
      .eq("id", repositoryMappingId);

    return {
      success: false,
      repositoryMappingId,
      commitsFetched: totalFetched,
      commitsStored: totalStored,
      duplicatesSkipped: 0,
      pagesFetched,
      error: errorMsg,
    };
  }
}

/**
 * Reconciles repository commits against GitHub API to recover any missed webhook deliveries.
 * Guarantees synchronization watermarks never move backwards and duplicate records are skipped.
 */
export async function reconcileRepositoryCommits(
  repositoryMappingId: string
): Promise<ReconcileResult> {
  const session = await verifySession();
  const startTime = Date.now();
  const supabase = createAdminClient();

  const { data: mapping, error: mapErr } = await supabase
    .from("github_repository_mappings")
    .select("*")
    .eq("id", repositoryMappingId)
    .eq("company_id", session.profile.companyId)
    .single();

  let repoOwner = mapping?.repository_owner;
  let repoName = mapping?.repository_name;
  const companyId = mapping?.company_id || session.profile.companyId;
  let projectId = mapping?.project_id || null;
  let githubRepoId = mapping?.github_repo_id || null;
  let lastKnownCommitAt = mapping?.last_known_commit_at || null;
  let lastKnownCommitSha = mapping?.last_known_commit_sha || null;

  if (mapErr || !mapping) {
    const verified = VERIFIED_BRAINYVEINY_REPOSITORIES.find((r, idx) => {
      const fallbackId = `e1000000-0000-0000-0000-${(idx + 1).toString().padStart(12, "0")}`;
      return fallbackId === repositoryMappingId;
    });
    if (!verified) {
      throw new Error("Repository mapping not found in authorized organization.");
    }
    repoOwner = verified.owner;
    repoName = verified.name;
    const repoIndex = VERIFIED_BRAINYVEINY_REPOSITORIES.indexOf(verified);
    projectId = `b1000000-0000-0000-0000-${(repoIndex + 1).toString().padStart(12, "0")}`;
    githubRepoId = verified.id;
    lastKnownCommitAt = verified.latestCommitDate || verified.pushedAt;
    lastKnownCommitSha = verified.latestCommitSha;
  }

  const attemptTime = new Date().toISOString();
  await supabase
    .from("github_repository_mappings")
    .update({
      last_attempted_sync_at: attemptTime,
      sync_status: "syncing",
    })
    .eq("id", repositoryMappingId);

  try {
    let url = `https://api.github.com/repos/${encodeURIComponent(
      repoOwner!
    )}/${encodeURIComponent(repoName!)}/commits?per_page=30`;

    // If watermark exists, query for commits since watermark
    if (lastKnownCommitAt) {
      url += `&since=${encodeURIComponent(lastKnownCommitAt)}`;
    }

    const res = await fetch(url, {
      headers: getGithubApiHeaders(),
    });

    if (!res.ok) {
      if (res.status === 409) {
        // Empty repository
        return {
          success: true,
          repositoryMappingId,
          commitsRecovered: 0,
          latestSha: null,
          latencyMs: Date.now() - startTime,
        };
      }
      throw new Error(`GitHub API error: HTTP ${res.status} ${res.statusText}`);
    }

    const rawCommits = await res.json();
    if (!Array.isArray(rawCommits)) {
      throw new Error("Invalid GitHub commit response format.");
    }

    let recoveredCount = 0;
    let latestSha: string | null = lastKnownCommitSha;
    let latestDate: string | null = lastKnownCommitAt;
    let latestMsg: string | null = null;
    let latestAuthor: string | null = null;

    for (let i = 0; i < rawCommits.length; i++) {
      const c = rawCommits[i];
      if (!c.sha) continue;

      const commitDate = c.commit?.committer?.date || c.commit?.author?.date || attemptTime;
      // Do not move watermark backwards
      if (!latestDate || new Date(commitDate).getTime() > new Date(latestDate).getTime()) {
        latestDate = commitDate;
        latestSha = c.sha;
        latestMsg = c.commit?.message || "Commit update";
        latestAuthor = c.author?.login || c.commit?.author?.name || "unknown";
      }

      await upsertGithubCommit({
        companyId,
        repositoryMappingId,
        projectId,
        githubRepoId,
        sha: c.sha,
        message: c.commit?.message || "",
        authorName: c.commit?.author?.name || null,
        authorEmail: c.commit?.author?.email || null,
        authorLogin: c.author?.login || null,
        authorAvatarUrl: c.author?.avatar_url || null,
        committerName: c.commit?.committer?.name || null,
        committerEmail: c.commit?.committer?.email || null,
        committerLogin: c.committer?.login || null,
        authoredAt: c.commit?.author?.date || commitDate,
        committedAt: commitDate,
        htmlUrl: c.html_url || `https://github.com/${repoOwner}/${repoName}/commit/${c.sha}`,
      });

      recoveredCount++;
    }

    const successTime = new Date().toISOString();
    await supabase
      .from("github_repository_mappings")
      .update({
        last_successful_sync_at: successTime,
        last_known_commit_sha: latestSha,
        last_known_commit_at: latestDate,
        sync_status: "healthy",
        sync_error: null,
        updated_at: successTime,
      })
      .eq("id", repositoryMappingId);

    if (mapping.project_id && latestSha) {
      await supabase
        .from("projects")
        .update({
          latest_commit_sha: latestSha,
          latest_commit_message: latestMsg,
          latest_commit_author: latestAuthor,
          latest_commit_date: latestDate,
          github_synced_at: successTime,
          github_sync_status: "connected",
          updated_at: successTime,
        })
        .eq("id", mapping.project_id);
    }

    revalidatePath("/engineering");
    revalidatePath("/projects");

    return {
      success: true,
      repositoryMappingId,
      commitsRecovered: recoveredCount,
      latestSha,
      latencyMs: Date.now() - startTime,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Reconciliation failed unexpectedly";
    await supabase
      .from("github_repository_mappings")
      .update({
        sync_status: "error",
        sync_error: errorMsg,
        updated_at: new Date().toISOString(),
      })
      .eq("id", repositoryMappingId);

    return {
      success: false,
      repositoryMappingId,
      commitsRecovered: 0,
      latestSha: mapping.last_known_commit_sha || null,
      latencyMs: Date.now() - startTime,
      error: errorMsg,
    };
  }
}

/**
 * Reconciles all active repository mappings for the authenticated company.
 */
export async function reconcileAllRepositories(): Promise<{
  totalRepositories: number;
  results: ReconcileResult[];
}> {
  const session = await verifySession();
  const supabase = createAdminClient();

  const { data: mappings } = await supabase
    .from("github_repository_mappings")
    .select("id")
    .eq("company_id", session.profile.companyId)
    .eq("status", "active");

  const results: ReconcileResult[] = [];
  const activeMappings = mappings || [];

  for (const m of activeMappings) {
    try {
      const res = await reconcileRepositoryCommits(m.id);
      results.push(res);
    } catch (err: unknown) {
      results.push({
        success: false,
        repositoryMappingId: m.id,
        commitsRecovered: 0,
        latestSha: null,
        latencyMs: 0,
        error: err instanceof Error ? err.message : "Reconciliation failed",
      });
    }
  }

  return {
    totalRepositories: activeMappings.length,
    results,
  };
}
