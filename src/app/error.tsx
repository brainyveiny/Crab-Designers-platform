"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/primitives";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log sanitized error report internally
    console.error("[CRAB PLATFORM ERROR]:", error.message);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center">
      <div className="w-12 h-12 rounded-[var(--radius-lg)] flex items-center justify-center bg-[var(--semantic-error-bg)] border border-[var(--semantic-error-border)] text-[var(--semantic-error-icon)] mb-4 animate-in zoom-in-95 duration-200">
        <AlertTriangle className="w-6 h-6 stroke-[1.75]" />
      </div>

      <h1 className="text-[20px] font-semibold text-[var(--text-primary)] tracking-tight">
        An unexpected error occurred
      </h1>

      <p className="mt-2 text-[13px] text-[var(--text-secondary)] max-w-md leading-relaxed">
        The application encountered an issue while processing your request. Your data remains secure.
      </p>

      {error.digest && (
        <span className="mt-2 font-mono text-[11px] text-[var(--text-tertiary)] bg-[var(--bg-surface-nested)] px-2 py-0.5 rounded-[var(--radius-xs)] border border-[var(--border-subtle)]">
          Event ID: {error.digest}
        </span>
      )}

      <div className="mt-6 flex items-center gap-3">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => reset()}
          icon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Try Again
        </Button>

        <Link href="/">
          <Button
            variant="ghost"
            size="sm"
            icon={<Home className="w-3.5 h-3.5" />}
          >
            Go to Home
          </Button>
        </Link>
      </div>
    </div>
  );
}
