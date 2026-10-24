"use client";

import { useActionState, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { loginWithPassword, loginWithOtp, loginAsDevPersona, type AuthActionResult } from "./actions";
import { Button } from "@/components/ui/primitives";
import { Shield, KeyRound, Mail, AlertCircle, CheckCircle2 } from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/";

  const [mode, setMode] = useState<"password" | "magic-link">("password");

  const [passwordState, passwordAction, isPasswordPending] = useActionState<
    AuthActionResult | null,
    FormData
  >(loginWithPassword, null);

  const [otpState, otpAction, isOtpPending] = useActionState<
    AuthActionResult | null,
    FormData
  >(loginWithOtp, null);

  const isPending = isPasswordPending || isOtpPending;
  const currentError =
    mode === "password" ? passwordState?.error : otpState?.error;
  const successMessage = mode === "magic-link" ? otpState?.message : null;

  return (
    <div className="w-full max-w-sm rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 shadow-[var(--shadow-lg)] backdrop-blur-md">
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand-subtle)] border border-[var(--brand-border)] text-[var(--brand)]">
          <Shield className="h-6 w-6 stroke-[2]" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
          Crab Designer Platform
        </h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Sign in to your organization workspace
        </p>
      </div>

      <div className="mb-5 flex rounded-[var(--radius-md)] bg-[var(--bg-base)] p-1 border border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => setMode("password")}
          className={`flex-1 rounded-[var(--radius-sm)] py-1.5 text-xs font-medium transition-all ${
            mode === "password"
              ? "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] shadow-sm"
              : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
          }`}
        >
          Password
        </button>
        <button
          type="button"
          onClick={() => setMode("magic-link")}
          className={`flex-1 rounded-[var(--radius-sm)] py-1.5 text-xs font-medium transition-all ${
            mode === "magic-link"
              ? "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] shadow-sm"
              : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
          }`}
        >
          Magic Link
        </button>
      </div>

      {currentError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--border-danger)] bg-[var(--danger-subtle)] p-3 text-xs text-[var(--danger)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{currentError}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--semantic-success-border)] bg-[var(--semantic-success-bg)] p-3 text-xs text-[var(--semantic-success-fg)]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {mode === "password" ? (
        <form action={passwordAction} className="space-y-4">
          <input type="hidden" name="redirectTo" value={redirectTo} />

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Email address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-tertiary)]" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="name@company.com"
                className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-base)] pl-9 pr-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--brand)] focus:outline-none focus:ring-1 focus:ring-[var(--brand)] transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-tertiary)]" />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="••••••••"
                className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-base)] pl-9 pr-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--brand)] focus:outline-none focus:ring-1 focus:ring-[var(--brand)] transition-colors"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="brand"
            size="lg"
            className="w-full mt-2"
            loading={isPending}
            disabled={isPending}
          >
            {isPending ? "Authenticating..." : "Sign in"}
          </Button>
        </form>
      ) : (
        <form action={otpAction} className="space-y-4">
          <input type="hidden" name="redirectTo" value={redirectTo} />

          <div>
            <label
              htmlFor="otp-email"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Email address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-tertiary)]" />
              <input
                id="otp-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="name@company.com"
                className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-base)] pl-9 pr-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--brand)] focus:outline-none focus:ring-1 focus:ring-[var(--brand)] transition-colors"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--text-tertiary)]">
              We will send a temporary one-click sign-in link to this address.
            </p>
          </div>

          <Button
            type="submit"
            variant="brand"
            size="lg"
            className="w-full mt-2"
            loading={isPending}
            disabled={isPending}
          >
            {isPending ? "Sending link..." : "Send Magic Link"}
          </Button>
        </form>
      )}

      {/* Preseeded Synthetic Development Personas (Fails closed in production) */}
      {(process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_ALLOW_DEV_PERSONAS === "true") && (
        <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Preseeded Demo Personas
            </span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] mb-3 text-center">
            Click any persona below to immediately log in and explore preseeded data:
          </p>
          <div className="space-y-2">
            {[
              {
                id: "a0000000-0000-0000-0000-000000000001",
                name: "Alex Vance",
                roleLabel: "Founder & Executive",
                email: "alex.vance+seed@crab.synthetic",
                badge: "Founder",
              },
              {
                id: "a0000000-0000-0000-0000-000000000002",
                name: "Elena Rostova",
                roleLabel: "Lead & Manager",
                email: "elena.rostova+seed@crab.synthetic",
                badge: "Manager",
              },
              {
                id: "a0000000-0000-0000-0000-000000000003",
                name: "Marcus Brody",
                roleLabel: "Designer & Member",
                email: "marcus.brody+seed@crab.synthetic",
                badge: "Member",
              },
            ].map((persona) => (
              <form key={persona.id} action={loginAsDevPersona}>
                <input type="hidden" name="personaId" value={persona.id} />
                <input type="hidden" name="redirectTo" value={redirectTo} />
                <button
                  type="submit"
                  className="w-full flex items-center justify-between p-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-base)] hover:bg-[var(--bg-hover)] hover:border-[var(--brand)] text-left transition-all group"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--brand)] transition-colors">
                      {persona.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-tertiary)]">
                      {persona.roleLabel}
                    </div>
                  </div>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-[var(--radius-xs)] bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] group-hover:border-[var(--brand)] group-hover:text-[var(--brand)] transition-colors">
                    {persona.badge} →
                  </span>
                </button>
              </form>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 border-t border-[var(--border-subtle)] pt-3 text-center">
        <p className="text-[11px] text-[var(--text-tertiary)]">
          Need an account? Contact your workspace administrator to receive an invitation.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-base)] p-4">
      <Suspense
        fallback={
          <div className="h-80 w-full max-w-sm rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 animate-pulse" />
        }
      >
        <LoginForm />
      </Suspense>
    </main>
  );
}
