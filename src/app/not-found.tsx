import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 p-8 text-center">
      <div className="w-12 h-12 rounded-[var(--radius-lg)] flex items-center justify-center bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-tertiary)]">
        <FileQuestion className="w-6 h-6 stroke-[1.5]" />
      </div>
      <h1 className="text-[22px] font-semibold text-[var(--text-primary)] tracking-tight">
        Page not found
      </h1>
      <p className="text-[13px] text-[var(--text-secondary)] max-w-sm">
        The page you&apos;re looking for doesn&apos;t exist or you don&apos;t have permission to access it.
      </p>
      <Link
        href="/"
        className="mt-2 px-4 py-2 rounded-[var(--radius-md)] bg-[var(--brand)] text-[var(--text-inverse)] text-[13px] font-medium hover:bg-[var(--brand-hover)] transition-colors"
      >
        Go to Home
      </Link>
    </div>
  );
}
