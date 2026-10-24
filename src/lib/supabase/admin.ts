import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getEnv } from "@/lib/env";

/**
 * Creates an elevated, server-only Supabase client utilizing SUPABASE_SERVICE_ROLE_KEY.
 *
 * CRITICAL ARCHITECTURAL CONSTRAINTS:
 * 1. Server-only isolation: Enforced via `import "server-only"`. This file will fail build
 *    if imported into any Client Component or browser bundle.
 * 2. Privilege boundary: Bypasses Row-Level Security (RLS).
 * 3. Scope of authority: Exclusively authorized for cryptographically verified external
 *    webhooks (e.g., GitHub HMAC-SHA256 verified ingestion) and background system jobs.
 * 4. Never use this client for ordinary user-initiated actions, CRUD operations, or
 *    bypassing membership/role authorization.
 * 5. Fail-closed: Throws immediately if SUPABASE_SERVICE_ROLE_KEY is absent or blank.
 */
export function createAdminClient(): SupabaseClient {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey || serviceRoleKey.trim().length === 0) {
    throw new Error(
      "[Crab Designer Platform Security] SUPABASE_SERVICE_ROLE_KEY is not configured on this server. " +
      "Privileged operations fail closed."
    );
  }

  const env = getEnv();

  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, serviceRoleKey.trim(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
