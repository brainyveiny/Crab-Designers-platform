"use server";

import { revalidatePath } from "next/cache";
import {
  getRepositoryCommits,
  backfillRepositoryCommits,
  reconcileRepositoryCommits,
  type PaginatedCommitsResult,
  type BackfillResult,
  type ReconcileResult,
} from "@/lib/server/github-commits";
import { requireRole } from "@/lib/dal";

export type ActionResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
};

/**
 * Server action to fetch paginated commits for a repository mapping.
 */
export async function getRepositoryCommitsAction(input: {
  mappingId: string;
  page?: number;
  pageSize?: number;
}): Promise<ActionResult<PaginatedCommitsResult>> {
  try {
    const result = await getRepositoryCommits(input.mappingId, {
      page: input.page || 1,
      pageSize: input.pageSize || 20,
    });
    return { success: true, data: result };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to load commits.";
    return { success: false, error: errorMsg };
  }
}

/**
 * Server action to trigger historical commit backfill for a mapped repository.
 */
export async function triggerRepositoryBackfillAction(input: {
  mappingId: string;
  maxPages?: number;
}): Promise<ActionResult<BackfillResult>> {
  try {
    await requireRole(["founder", "admin", "manager"]);
    const result = await backfillRepositoryCommits(input.mappingId, {
      maxPages: input.maxPages || 5,
    });

    revalidatePath("/engineering");
    revalidatePath("/projects");

    if (!result.success) {
      return { success: false, error: result.error || "Backfill failed", data: result };
    }

    return {
      success: true,
      data: result,
      message: `Backfilled ${result.commitsStored} commits across ${result.pagesFetched} pages.`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to backfill commits.";
    return { success: false, error: errorMsg };
  }
}

/**
 * Server action to trigger immediate reconciliation for a repository.
 */
export async function triggerRepositoryReconcileAction(input: {
  mappingId: string;
}): Promise<ActionResult<ReconcileResult>> {
  try {
    await requireRole(["founder", "admin", "manager"]);
    const result = await reconcileRepositoryCommits(input.mappingId);

    revalidatePath("/engineering");
    revalidatePath("/projects");

    if (!result.success) {
      return { success: false, error: result.error || "Reconciliation failed", data: result };
    }

    return {
      success: true,
      data: result,
      message: `Reconciliation completed: recovered ${result.commitsRecovered} commits (${result.latencyMs}ms).`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to reconcile repository.";
    return { success: false, error: errorMsg };
  }
}
