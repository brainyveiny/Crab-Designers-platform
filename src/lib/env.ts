import { z } from "zod";

/**
 * Validated client/shared environment variable schema for Supabase integration.
 * In accordance with Milestone 2 security constraints:
 * - Only public Supabase URL and publishable anon key are required.
 * - SUPABASE_SERVICE_ROLE_KEY is intentionally excluded from the client schema.
 * - Privileged secrets must never be exposed to browser bundles.
 */
export const clientEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string({
      error: "NEXT_PUBLIC_SUPABASE_URL is required.",
    })
    .url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL (e.g., https://your-project.supabase.co)"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string({
      error: "NEXT_PUBLIC_SUPABASE_ANON_KEY is required.",
    })
    .min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY cannot be empty."),
  NEXT_PUBLIC_APP_URL: z
    .string()
    .url("NEXT_PUBLIC_APP_URL must be a valid URL.")
    .default("http://localhost:3000"),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

/**
 * Validates environment variables and throws an informative, actionable error message
 * detailing exactly which variables are missing or malformed.
 */
export function validateEnv(rawEnv: Record<string, string | undefined> = process.env): ClientEnv {
  const result = clientEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: rawEnv.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: rawEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: rawEnv.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  });

  if (!result.success) {
    const errorDetails = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(
      `[Crab Designer Platform] Missing or invalid Supabase environment configuration:\n${errorDetails}\n\n` +
      `To resolve:\n` +
      `  1. Copy .env.local.example to .env.local\n` +
      `  2. Set your Supabase project URL and anon public key\n` +
      `  3. Restart the development server`
    );
  }

  return result.data;
}

let cachedEnv: ClientEnv | null = null;

/**
 * Returns the validated environment configuration.
 * Uses cached validation to avoid re-parsing on every call.
 */
export function getEnv(): ClientEnv {
  if (!cachedEnv) {
    cachedEnv = validateEnv();
  }
  return cachedEnv;
}
