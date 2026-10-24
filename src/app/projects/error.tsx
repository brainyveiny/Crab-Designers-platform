"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export default function ProjectsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[PROJECTS ROUTE ERROR]:", error.message);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center">
      <div className="w-12 h-12 rounded-[var(--radius-lg)] flex items-center justify-center bg-[var(--semantic-error-bg)] border border-[var(--semantic-error-border)] text-[var(--semantic-error-icon)] mb-4">
        <AlertCircle className="w-6 h-6 stroke-[1.75]" />
      </div>

      <h1 className="text-[18px] font-semibold text-[var(--text-primary)] tracking-tight">
        Unable to load projects
      </h1>

      <p className="mt-2 text-[13px] text-[var(--text-secondary)] max-w-sm">
        We encountered a problem fetching your organization&apos;s workspace initiatives. Please verify your connection or try again.
      </p>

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
            icon={<ArrowLeft className="w-3.5 h-3.5" />}
          >
            Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
