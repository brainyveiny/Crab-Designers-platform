import { createBrowserClient } from "@supabase/ssr";
import { getEnv } from "@/lib/env";
import { createFastDevFetch } from "./dev-fetch";

/**
 * Creates a browser-compatible Supabase client using @supabase/ssr.
 *
 * Security boundary:
 * - Uses strictly public credentials (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY).
 * - Privileged or service-role keys are never accepted or referenced here.
 * - Handles authentication state in browser cookies automatically.
 */
export function createClient() {
  const env = getEnv();

  return createBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      global: {
        fetch: createFastDevFetch(env.NEXT_PUBLIC_SUPABASE_URL),
      },
    }
  );
}
