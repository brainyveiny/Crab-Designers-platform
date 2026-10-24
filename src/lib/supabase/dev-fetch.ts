/**
 * Fast development fetch adapter for Supabase client.
 *
 * When using local development placeholder credentials (e.g. placeholder-project.supabase.co),
 * outgoing fetch requests to non-existent remote Supabase hosts hang for TCP/TLS connection
 * timeouts (8-10 seconds per query) and cause PostgREST exponential backoff retries.
 *
 * By intercepting placeholder hosts and immediately returning a 404 (Not Found),
 * queries resolve in ~1ms, allowing the application's built-in prototype fallbacks to render
 * instantly instead of stalling for 70+ seconds per page.
 *
 * In production or when real Supabase credentials are configured, standard fetch is used
 * with an AbortSignal timeout to prevent network stalls.
 */
export function createFastDevFetch(supabaseUrl: string) {
  const isPlaceholder =
    !supabaseUrl ||
    supabaseUrl.includes("placeholder-project") ||
    supabaseUrl.includes("placeholder-anon-key");

  return (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (isPlaceholder) {
      return Promise.resolve(
        new Response(
          JSON.stringify({
            message: "Local development placeholder environment (database offline)",
            code: "PGRST116",
            details: "Operating in fast prototype dev mode.",
          }),
          {
            status: 404,
            statusText: "Not Found",
            headers: { "Content-Type": "application/json" },
          }
        )
      );
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const signal = init?.signal
      ? AbortSignal.any([init.signal, controller.signal])
      : controller.signal;

    return fetch(input, { ...init, signal }).finally(() =>
      clearTimeout(timeoutId)
    );
  };
}
