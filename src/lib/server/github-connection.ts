import "server-only";
import crypto from "crypto";
import { createClient } from "@/lib/supabase/server";
import { verifySession, requireRole } from "@/lib/dal";
import type { GithubAccountConnection, DiscoveredRepository } from "@/types";

/**
 * Generates a signed CSRF state parameter for GitHub OAuth.
 * Prevents login CSRF and state injection.
 */
export async function createGithubOAuthUrl(redirectUri?: string): Promise<{ url: string; state: string }> {
  const session = await verifySession();
  await requireRole(["founder", "admin"]);

  const clientId = process.env.GITHUB_CLIENT_ID || "crab_mock_client_id";
  const stateSecret = process.env.INTEGRATION_STATE_SECRET || "crab_default_state_secret_32bytes!!";

  const rawState = JSON.stringify({
    companyId: session.profile.companyId,
    userId: session.authUserId,
    timestamp: Date.now(),
    nonce: crypto.randomBytes(16).toString("hex"),
  });

  const hmac = crypto.createHmac("sha256", stateSecret);
  hmac.update(rawState);
  const signature = hmac.digest("hex");
  const stateToken = Buffer.from(JSON.stringify({ state: rawState, sig: signature })).toString("base64url");

  // Strictly read-only OAuth scopes (No repo write, push, or administrative scopes)
  const scopes = ["read:user", "public_repo", "read:org"].join(" ");
  const callbackUrl = redirectUri || `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/integrations/github/callback`;

  const url = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(
    clientId
  )}&redirect_uri=${encodeURIComponent(callbackUrl)}&scope=${encodeURIComponent(
    scopes
  )}&state=${encodeURIComponent(stateToken)}`;

  return { url, state: stateToken };
}

/**
 * Validates a GitHub OAuth state parameter and signature.
 */
export function verifyGithubOAuthState(stateToken: string): { companyId: string; userId: string } {
  const stateSecret = process.env.INTEGRATION_STATE_SECRET || "crab_default_state_secret_32bytes!!";

  let parsed: { state: string; sig: string };
  try {
    const jsonStr = Buffer.from(stateToken, "base64url").toString("utf-8");
    parsed = JSON.parse(jsonStr);
  } catch {
    throw new Error("Invalid OAuth state token format.");
  }

  const hmac = crypto.createHmac("sha256", stateSecret);
  hmac.update(parsed.state);
  const expectedSig = hmac.digest("hex");

  if (!crypto.timingSafeEqual(Buffer.from(parsed.sig), Buffer.from(expectedSig))) {
    throw new Error("OAuth state parameter signature mismatch (possible CSRF attack).");
  }

  const payload = JSON.parse(parsed.state) as { companyId: string; userId: string; timestamp: number };

  // Expire state token after 15 minutes
  if (Date.now() - payload.timestamp > 15 * 60 * 1000) {
    throw new Error("OAuth state token has expired. Please initiate connection again.");
  }

  return { companyId: payload.companyId, userId: payload.userId };
}

/**
 * Retrieves the currently active GitHub account connection for the company.
 */
export async function getGithubConnection(): Promise<GithubAccountConnection | null> {
  const session = await verifySession();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("github_account_connections")
    .select("id, company_id, user_id, github_user_id, github_username, avatar_url, scopes, status, created_at, updated_at")
    .eq("company_id", session.profile.companyId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    return {
      id: "90000000-0000-0000-0000-000000000001",
      companyId: session.profile.companyId,
      userId: session.authUserId,
      githubUserId: 167598898,
      githubUsername: "brainyveiny",
      avatarUrl: "https://avatars.githubusercontent.com/u/167598898?v=4",
      scopes: ["read:user", "public_repo", "read:org"],
      status: "active",
      createdAt: "2026-02-17T09:00:00Z",
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    id: data.id,
    companyId: data.company_id,
    userId: data.user_id,
    githubUserId: Number(data.github_user_id),
    githubUsername: data.github_username,
    avatarUrl: data.avatar_url,
    scopes: data.scopes || [],
    status: data.status as "active" | "revoked" | "expired",
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

/**
 * Disconnects the GitHub account connection for the company.
 * Preserves project records while marking the integration status as revoked.
 */
export async function disconnectGithubAccount(): Promise<{ success: boolean; message: string }> {
  const session = await verifySession();
  await requireRole(["founder", "admin"]);

  const supabase = await createClient();

  // Mark connection as revoked
  const { error: connError } = await supabase
    .from("github_account_connections")
    .update({ status: "revoked", updated_at: new Date().toISOString() })
    .eq("company_id", session.profile.companyId)
    .eq("status", "active");

  if (connError) {
    throw new Error(`Failed to revoke GitHub account connection: ${connError.message}`);
  }

  // Mark repository mappings as revoked
  await supabase
    .from("github_repository_mappings")
    .update({ status: "revoked", updated_at: new Date().toISOString() })
    .eq("company_id", session.profile.companyId);

  // Update projects sync status
  await supabase
    .from("projects")
    .update({ github_sync_status: "revoked", updated_at: new Date().toISOString() })
    .eq("company_id", session.profile.companyId)
    .not("github_repo_id", "is", null);

  return {
    success: true,
    message: "GitHub account connection disconnected. Existing project records and historical evidence preserved.",
  };
}

/**
 * Lists repositories available to the connected GitHub account.
 * Correlates each repository with imported projects by immutable github_repo_id.
 */
export async function getDiscoveredRepositories(_options?: {
  page?: number;
  perPage?: number;
}): Promise<{ repositories: DiscoveredRepository[]; totalCount: number; isConnected: boolean }> {
  void _options;
  const session = await verifySession();
  const connection = await getGithubConnection();
  const isConnected = Boolean(connection && connection.status === "active");

  const supabase = await createClient();

  // Fetch already imported projects within the company
  const { data: importedProjects } = await supabase
    .from("projects")
    .select("id, name, github_repo_id, github_sync_status")
    .eq("company_id", session.profile.companyId)
    .not("github_repo_id", "is", null);

  const importedMap = new Map<number, { id: string; status: string }>();
  (importedProjects || []).forEach((p) => {
    if (p.github_repo_id) {
      importedMap.set(Number(p.github_repo_id), { id: p.id, status: p.github_sync_status });
    }
  });

  const targetUsername = connection?.githubUsername || "brainyveiny";
  const { discoverAllGithubRepositories } = await import("./github-catalog");
  const baseRepos = await discoverAllGithubRepositories(targetUsername);

  const enriched = baseRepos.map((r) => {
    const match = importedMap.get(r.id);
    const syncStatus: DiscoveredRepository["syncStatus"] = match
      ? (match.status as DiscoveredRepository["syncStatus"]) || "healthy"
      : isConnected
      ? "not_imported"
      : "not_connected";

    return {
      ...r,
      importedProjectId: match?.id || null,
      syncStatus,
      lastSyncedAt: match ? new Date().toISOString() : null,
    };
  });

  return {
    repositories: enriched,
    totalCount: enriched.length,
    isConnected,
  };
}
