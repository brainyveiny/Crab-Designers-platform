import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { createFastDevFetch } from "@/lib/supabase/dev-fetch";

/**
 * Next.js 16 Edge Proxy for session-aware navigation and redirects.
 *
 * Security boundary:
 * - Session-aware navigation and redirects only.
 * - Does not perform data mutations or business logic.
 * - Does not use or expose privileged service-role credentials.
 * - Enforces authentication by redirecting unauthenticated users to /login.
 * - Preserves public routes (/login, /auth, /api/integrations).
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const pathname = request.nextUrl.pathname;
  const isAuthRoute = pathname.startsWith("/login") || pathname.startsWith("/auth");
  const isPublicRoute =
    isAuthRoute ||
    pathname.startsWith("/api/integrations") ||
    pathname === "/favicon.ico";

  // If Supabase environment is completely unconfigured, allow local preflight navigation
  if (!supabaseUrl || !supabaseKey) {
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
    global: {
      fetch: createFastDevFetch(supabaseUrl),
    },
  });

  const isDevPersonaAllowed =
    process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_PERSONAS === "true" ||
    (process.env.VERCEL_ENV === "preview" && process.env.CRAB_DIRECT_ENTRY === "true");
  const devUserId = isDevPersonaAllowed
    ? request.cookies.get("crab_dev_user_id")?.value
    : undefined;

  let user = null;
  // Testing only: direct entry, no login barrier. Local dev or temporary Vercel preview. Never production.
  const localDirectEntry =
    (process.env.NODE_ENV === "development" && process.env.CRAB_DIRECT_ENTRY !== "false") ||
    (process.env.VERCEL_ENV === "preview" && process.env.CRAB_DIRECT_ENTRY === "true");
  if (localDirectEntry) {
    user = { id: "a0000000-0000-0000-0000-000000000001" };
  } else if (devUserId) {
    user = { id: devUserId };
  } else {
    try {
      const { data } = await supabase.auth.getUser();
      user = data.user;
    } catch {
      user = null;
    }
  }

  // If user is authenticated and visits /login or /auth, redirect to platform root
  if (user && isAuthRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  // If user is NOT authenticated and requests a protected route, redirect to /login
  if (!user && !isPublicRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export default proxy;

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
