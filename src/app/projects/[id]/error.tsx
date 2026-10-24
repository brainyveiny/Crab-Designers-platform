"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw, Folder } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export default function ProjectWorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[PROJECT WORKSPACE ERROR]:", error.message);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] p-8 text-center bg-[var(--bg-base)]">
      <div className="w-12 h-12 rounded-[var(--radius-lg)] flex items-center justify-center bg-[var(--semantic-error-bg)] border border-[var(--semantic-error-border)] text-[var(--semantic-error-icon)] mb-4 animate-in zoom-in-95 duration-150">
        <AlertCircle className="w-6 h-6 stroke-[1.75]" />
      </div>

      <h1 className="text-[18px] font-semibold text-[var(--text-primary)] tracking-tight">
        Project workspace unavailable
      </h1>

      <p className="mt-2 text-[13px] text-[var(--text-secondary)] max-w-sm">
        We were unable to load this project workspace. The initiative may have been removed, or you may lack permissions to view its resources.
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

        <Link href="/projects">
          <Button
            variant="ghost"
            size="sm"
            icon={<Folder className="w-3.5 h-3.5" />}
          >
            All Projects
          </Button>
        </Link>
      </div>
    </div>
  );
}
