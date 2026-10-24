"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const passwordLoginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  redirectTo: z.string().optional(),
});

const otpLoginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  redirectTo: z.string().optional(),
});

export type AuthActionResult = {
  success?: boolean;
  error?: string;
  message?: string;
};

/**
 * Sign in using email and password.
 * Enforces server-side validation and Supabase Auth session creation.
 */
export async function loginWithPassword(
  _prevState: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const rawData = {
    email: formData.get("email"),
    password: formData.get("password"),
    redirectTo: formData.get("redirectTo") || "/",
  };

  const parsed = passwordLoginSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      error: error.message,
    };
  }

  // Safe redirect — ensure relative destination to prevent open-redirect vulnerabilities
  const destination =
    parsed.data.redirectTo && parsed.data.redirectTo.startsWith("/")
      ? parsed.data.redirectTo
      : "/";

  redirect(destination);
}

/**
 * Request passwordless Magic Link / OTP.
 */
export async function loginWithOtp(
  _prevState: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const rawData = {
    email: formData.get("email"),
    redirectTo: formData.get("redirectTo") || "/",
  };

  const parsed = otpLoginSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      shouldCreateUser: false, // Disallow arbitrary user creation via OTP
    },
  });

  if (error) {
    return {
      error: error.message,
    };
  }

  return {
    success: true,
    message: "A secure login link has been sent to your email address.",
  };
}

import { cookies } from "next/headers";

/**
 * Developer quick sign-in action (local development mode).
 * Allows signing in as preseeded synthetic personas (Founder, Lead, Member).
 */
export async function loginAsDevPersona(formData: FormData): Promise<void> {
  const isDevAllowed =
    process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_PERSONAS === "true";

  if (!isDevAllowed) {
    throw new Error("Development persona quick sign-in is disabled in production environments.");
  }

  const personaId = formData.get("personaId") as string;
  const redirectTo = (formData.get("redirectTo") as string) || "/";

  if (!personaId) {
    throw new Error("Persona ID is required");
  }

  const cookieStore = await cookies();
  cookieStore.set("crab_dev_user_id", personaId, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });

  const destination = redirectTo.startsWith("/") ? redirectTo : "/";
  redirect(destination);
}

/**
 * Sign out current session and redirect to /login.
 */
export async function signOut() {
  const cookieStore = await cookies();
  cookieStore.delete("crab_dev_user_id");

  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Gracefully ignore Supabase errors in dev mode
  }

  redirect("/login");
}
