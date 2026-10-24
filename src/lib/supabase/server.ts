import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getEnv } from "@/lib/env";
import { createFastDevFetch } from "./dev-fetch";

/**
 * Creates a server-side Supabase client for Server Components, Server Actions,
 * and Route Handlers using @supabase/ssr with Next.js cookie integration.
 *
 * Security boundary:
 * - Operates under the user's authenticated session context (via cookies).
 * - Uses publishable/anon credentials with session tokens to enforce RLS on the database.
 * - Does not use or expose service-role credentials.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const env = getEnv();

  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing user sessions.
          }
        },
      },
      global: {
        fetch: createFastDevFetch(env.NEXT_PUBLIC_SUPABASE_URL),
      },
    }
  );
}
