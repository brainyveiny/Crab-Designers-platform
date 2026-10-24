import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

interface AccessDeniedProps {
  title?: string;
  message?: string;
  actionHref?: string;
  actionLabel?: string;
  compact?: boolean;
}

export function AccessDenied({
  title = "Access Restricted",
  message = "You do not have permission to view or manage this resource. If you require access, please contact your workspace administrator or venture lead.",
  actionHref = "/projects",
  actionLabel = "Return to Projects",
  compact = false,
}: AccessDeniedProps) {
  if (compact) {
    return (
      <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center space-y-2">
        <div className="w-8 h-8 mx-auto rounded-full bg-[var(--bg-hover)] flex items-center justify-center text-[var(--text-tertiary)]">
          <ShieldAlert className="w-4 h-4 text-[var(--text-secondary)]" />
        </div>
        <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">{title}</h4>
        <p className="text-[12px] text-[var(--text-tertiary)] max-w-sm mx-auto leading-relaxed">{message}</p>
        {actionHref && (
          <div className="pt-1">
            <Link
              href={actionHref}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-primary)] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {actionLabel}
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center p-8 min-h-[400px]">
      <div className="max-w-md w-full text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-[var(--bg-hover)] border border-[var(--border-subtle)] flex items-center justify-center">
          <ShieldAlert className="w-6 h-6 text-[var(--text-primary)] stroke-[1.5]" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-[18px] font-semibold text-[var(--text-primary)] tracking-tight">
            {title}
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
            {message}
          </p>
        </div>
        <div className="pt-2">
          <Link
            href={actionHref}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-[13px] font-medium rounded-[var(--radius-sm)] bg-[var(--text-primary)] text-[var(--text-inverse)] hover:opacity-90 transition-opacity"
          >
            <ArrowLeft className="w-4 h-4" />
            {actionLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
