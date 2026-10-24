"use server";

import { revalidatePath } from "next/cache";
import {
  importGithubRepository,
  type ImportRepositoryInput,
} from "@/lib/server/github-sync";
import {
  disconnectGithubAccount,
  createGithubOAuthUrl,
} from "@/lib/server/github-connection";
import { createClient } from "@/lib/supabase/server";
import { verifySession, requireRole } from "@/lib/dal";
import {
  createRepositoryMapping,
  type GithubRepositoryMapping,
} from "@/lib/server/engineering";
import type { Project } from "@/types";

export type ActionResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
};

/**
 * Generates a signed GitHub OAuth authorization URL for the initiating founder/admin.
 */
export async function getGithubOAuthUrlAction(): Promise<ActionResult<{ url: string }>> {
  try {
    await requireRole(["founder", "admin"]);
    const { url } = await createGithubOAuthUrl();
    return { success: true, data: { url } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to generate GitHub OAuth URL.",
    };
  }
}

/**
 * Server action to connect a GitHub account.
 * In staging/local environments, allows establishing connection smoothly.
 */
export async function connectGithubMockAction(
  username: string
): Promise<ActionResult<{ username: string }>> {
  try {
    const session = await verifySession();
    await requireRole(["founder", "admin"]);

    const cleanUsername = username.trim() || "brainyveiny";
    const supabase = await createClient();

    const now = new Date().toISOString();
    const { error } = await supabase.from("github_account_connections").upsert(
      {
        company_id: session.profile.companyId,
        user_id: session.authUserId,
        github_user_id: 167598898,
        github_username: cleanUsername,
        avatar_url: `https://avatars.githubusercontent.com/u/167598898?v=4`,
        scopes: ["read:user", "public_repo", "read:org"],
        status: "active",
        encrypted_access_token: "mock_encrypted_oauth_token_vault_key",
        created_at: now,
        updated_at: now,
      },
      { onConflict: "company_id,github_user_id" }
    );

    if (error) {
      throw new Error(`Failed to establish GitHub connection: ${error.message}`);
    }

    revalidatePath("/integrations");
    return {
      success: true,
      data: { username: cleanUsername },
      message: `GitHub account @${cleanUsername} connected successfully.`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to connect GitHub account.",
    };
  }
}

/**
 * Server action to disconnect the GitHub account.
 */
export async function disconnectGithubAction(): Promise<ActionResult<void>> {
  try {
    const result = await disconnectGithubAccount();
    revalidatePath("/integrations");
    return { success: true, message: result.message };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to disconnect GitHub account.",
    };
  }
}

/**
 * Server action to import an individual GitHub repository as a Project.
 */
export async function importRepositoryAction(
  input: ImportRepositoryInput
): Promise<ActionResult<Project>> {
  try {
    const result = await importGithubRepository(input);
    revalidatePath("/integrations");
    revalidatePath("/projects");
    revalidatePath(`/projects/${result.project.id}`);
    revalidatePath("/");

    return {
      success: true,
      data: result.project,
      message: result.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to import GitHub repository.",
    };
  }
}

/**
 * Server action to create a GitHub repository mapping for webhooks.
 */
export async function createRepositoryMappingAction(input: {
  ventureId: string;
  repositoryOwner: string;
  repositoryName: string;
  autoCloseMilestones?: boolean;
}): Promise<ActionResult<GithubRepositoryMapping>> {
  try {
    await requireRole(["founder", "admin"]);
    const mapping = await createRepositoryMapping({
      ventureId: input.ventureId,
      repositoryOwner: input.repositoryOwner,
      repositoryName: input.repositoryName,
      autoCloseMilestones: input.autoCloseMilestones ?? false,
    });
    revalidatePath("/engineering");
    revalidatePath("/integrations");
    return { success: true, data: mapping };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create repository mapping.";
    return { success: false, error: msg };
  }
}
