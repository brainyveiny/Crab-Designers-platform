import { cn } from "@/lib/utils";
import type { UserRole, VentureRole, AccountStatus } from "@/types";

interface RoleBadgeProps {
  role: UserRole | VentureRole | string;
  type?: "org" | "venture";
  className?: string;
}

export function RoleBadge({ role, type = "org", className }: RoleBadgeProps) {
  const normalized = role.toLowerCase();

  let colorClasses = "bg-[var(--bg-hover)] text-[var(--text-secondary)] border-[var(--border-subtle)]";

  if (normalized === "founder") {
    colorClasses = "bg-amber-500/10 text-amber-300 border-amber-500/20";
  } else if (normalized === "admin") {
    colorClasses = "bg-purple-500/10 text-purple-300 border-purple-500/20";
  } else if (normalized === "manager" || normalized === "lead") {
    colorClasses = "bg-blue-500/10 text-blue-300 border-blue-500/20";
  } else if (normalized === "collaborator") {
    colorClasses = "bg-emerald-500/10 text-emerald-300 border-emerald-500/20";
  } else if (normalized === "viewer") {
    colorClasses = "bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border-[var(--border-subtle)]";
  }

  const label =
    type === "venture"
      ? `Venture ${normalized.charAt(0).toUpperCase() + normalized.slice(1)}`
      : normalized.charAt(0).toUpperCase() + normalized.slice(1);

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-medium border capitalize leading-none whitespace-nowrap shrink-0 select-none",
        colorClasses,
        className
      )}
    >
      {label}
    </span>
  );
}

interface StatusBadgeProps {
  status: AccountStatus | string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const normalized = status.toLowerCase();

  let colorClasses = "bg-[var(--bg-hover)] text-[var(--text-secondary)] border-[var(--border-subtle)]";

  if (normalized === "active") {
    colorClasses = "bg-emerald-500/10 text-emerald-300 border-emerald-500/20";
  } else if (normalized === "invited") {
    colorClasses = "bg-blue-500/10 text-blue-300 border-blue-500/20";
  } else if (normalized === "suspended") {
    colorClasses = "bg-rose-500/10 text-rose-300 border-rose-500/20";
  } else if (normalized === "deactivated") {
    colorClasses = "bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border-[var(--border-subtle)]";
  }

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-medium border capitalize leading-none whitespace-nowrap shrink-0 select-none",
        colorClasses,
        className
      )}
    >
      {normalized}
    </span>
  );
}
