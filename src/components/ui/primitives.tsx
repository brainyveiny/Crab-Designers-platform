import { cn } from "@/lib/utils";
import { forwardRef } from "react";
import {
  AlertCircle,
  ArrowUp,
  Minus,
  ArrowDown,
  Lock,
  Users,
  Building2,
  Folder,
  BookOpen,
  Zap,
  ShoppingBag,
  Layers,
} from "lucide-react";
import type {
  WorkItemStatus,
  WorkItemPriority,
  ProjectStatus,
  ProjectHealth,
  Visibility,
  MetricFreshness,
  SubmissionStatus,
} from "@/types";

// ─── Button ───────────────────────────────────────────────────────

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "brand";
type ButtonSize = "xs" | "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--text-primary)] text-[var(--text-inverse)] hover:opacity-90 shadow-sm active:scale-[0.98]",
  secondary:
    "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-default)] shadow-sm active:scale-[0.98]",
  ghost:
    "bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.98]",
  danger:
    "bg-[var(--danger-subtle)] text-[var(--danger)] border border-[var(--border-danger)] hover:bg-[var(--danger)] hover:text-white active:scale-[0.98]",
  brand:
    "bg-[var(--brand)] text-[var(--text-inverse)] hover:bg-[var(--brand-hover)] shadow-sm active:scale-[0.98]",
};

const sizeStyles: Record<ButtonSize, string> = {
  xs: "h-7 px-2.5 text-[12px] gap-1.5 rounded-[var(--radius-sm)] leading-5",
  sm: "h-8 px-3 text-[13.5px] gap-2 rounded-[var(--radius-sm)] leading-5",
  md: "h-9 px-3.5 text-[14px] sm:text-[15px] gap-2 rounded-[var(--radius-md)] leading-5",
  lg: "h-10 px-4 text-[15px] sm:text-[16px] gap-2.5 rounded-[var(--radius-md)] leading-5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "secondary",
      size = "md",
      loading = false,
      icon,
      iconRight,
      children,
      className,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center font-medium select-none whitespace-nowrap shrink-0",
          "transition-all duration-[var(--duration-fast)] ease-out",
          "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-base)]",
          "disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none",
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {loading ? (
          <span className="shrink-0 inline-flex items-center justify-center leading-none text-current">
            <span className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
          </span>
        ) : (
          icon && (
            <span className="shrink-0 inline-flex items-center justify-center leading-none text-current [&>svg]:w-4 [&>svg]:h-4 [&>svg]:stroke-[2]">
              {icon}
            </span>
          )
        )}
        {children && (
          <span className="inline-flex items-center gap-2 leading-5 [&>svg]:w-4 [&>svg]:h-4 [&>svg]:stroke-[2] [&>svg]:shrink-0">
            {children}
          </span>
        )}
        {iconRight && !loading && (
          <span className="shrink-0 inline-flex items-center justify-center leading-none text-current [&>svg]:w-4 [&>svg]:h-4 [&>svg]:stroke-[2]">
            {iconRight}
          </span>
        )}
      </button>
    );
  }
);
Button.displayName = "Button";

// ─── Badge ────────────────────────────────────────────────────────

type BadgeVariant =
  | "default"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "todo"
  | "inprogress"
  | "review"
  | "done"
  | "blocked"
  | "cancelled";

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}

const badgeVariantStyles: Record<BadgeVariant, string> = {
  default: "bg-[var(--bg-surface-nested)] text-[var(--text-secondary)] border border-[var(--border-subtle)]",
  brand: "bg-[var(--brand-subtle)] text-[var(--brand)] border border-[var(--brand-border)]",
  success: "bg-[var(--semantic-success-bg)] text-[var(--semantic-success-fg)] border border-[var(--semantic-success-border)]",
  warning: "bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning-fg)] border border-[var(--semantic-warning-border)]",
  danger: "bg-[var(--semantic-blocked-bg)] text-[var(--semantic-blocked-fg)] border border-[var(--semantic-blocked-border)]",
  info: "bg-[var(--semantic-info-bg)] text-[var(--semantic-info-fg)] border border-[var(--semantic-info-border)]",
  todo: "bg-[var(--semantic-neutral-bg)] text-[var(--semantic-neutral-fg)] border border-[var(--semantic-neutral-border)]",
  inprogress: "bg-[var(--semantic-info-bg)] text-[var(--semantic-info-fg)] border border-[var(--semantic-info-border)]",
  review: "bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning-fg)] border border-[var(--semantic-warning-border)]",
  done: "bg-[var(--semantic-success-bg)] text-[var(--semantic-success-fg)] border border-[var(--semantic-success-border)]",
  blocked: "bg-[var(--semantic-blocked-bg)] text-[var(--semantic-blocked-fg)] border border-[var(--semantic-blocked-border)]",
  cancelled: "bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]",
};

const badgeDotColors: Record<BadgeVariant, string> = {
  default: "bg-[var(--text-tertiary)]",
  brand: "bg-[var(--brand)]",
  success: "bg-[var(--semantic-success-icon)]",
  warning: "bg-[var(--semantic-warning-icon)]",
  danger: "bg-[var(--semantic-blocked-icon)]",
  info: "bg-[var(--semantic-info-icon)]",
  todo: "bg-[var(--semantic-neutral-icon)]",
  inprogress: "bg-[var(--semantic-info-icon)]",
  review: "bg-[var(--semantic-warning-icon)]",
  done: "bg-[var(--semantic-success-icon)]",
  blocked: "bg-[var(--semantic-blocked-icon)]",
  cancelled: "bg-[var(--text-tertiary)]",
};

export function Badge({
  children,
  variant = "default",
  dot = false,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[var(--radius-full)] border",
        "text-[12px] font-medium tracking-normal select-none shrink-0 whitespace-nowrap leading-none",
        badgeVariantStyles[variant],
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            "w-1.5 h-1.5 rounded-full shrink-0",
            badgeDotColors[variant]
          )}
        />
      )}
      {children}
    </span>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────

interface AvatarProps {
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
  imageUrl?: string | null;
  className?: string;
}

const avatarSizes = {
  xs: "w-4 h-4 text-[9px]",
  sm: "w-5 h-5 text-[10px]",
  md: "w-7 h-7 text-[11px]",
  lg: "w-9 h-9 text-[13px]",
};

import { avatarColor, initials } from "@/lib/utils";

export function Avatar({ name, size = "md", imageUrl, className }: AvatarProps) {
  const bg = avatarColor(name);
  const label = initials(name);

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full",
        "font-medium shrink-0 select-none overflow-hidden border border-white/[0.08]",
        avatarSizes[size],
        className
      )}
      style={{
        backgroundColor: imageUrl ? undefined : bg + "26",
        color: bg,
      }}
      title={name}
      aria-label={name}
    >
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={name}
          className="w-full h-full rounded-full object-cover"
        />
      ) : (
        label
      )}
    </span>
  );
}

// ─── Divider ──────────────────────────────────────────────────────

interface DividerProps {
  className?: string;
  orientation?: "horizontal" | "vertical";
}

export function Divider({
  className,
  orientation = "horizontal",
}: DividerProps) {
  return (
    <div
      role="separator"
      className={cn(
        "shrink-0 bg-[var(--border-subtle)]",
        orientation === "horizontal" ? "w-full h-px" : "h-full w-px",
        className
      )}
    />
  );
}

// ─── Card / Surface ───────────────────────────────────────────────

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  interactive?: boolean;
  variant?: "default" | "elevated" | "nested" | "borderless";
  padding?: "none" | "sm" | "md" | "lg";
}

const cardPadding = {
  none: "",
  sm: "p-3",
  md: "p-4",
  lg: "p-5",
};

const cardVariantStyles = {
  default: "bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xs",
  elevated: "bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] shadow-sm",
  nested: "bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)]/70",
  borderless: "bg-[var(--bg-surface)] border-0",
};

export function Card({
  children,
  className,
  onClick,
  interactive = false,
  variant = "default",
  padding = "md",
}: CardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-[var(--radius-lg)]",
        cardVariantStyles[variant],
        cardPadding[padding],
        interactive &&
          "cursor-pointer transition-all duration-[var(--duration-fast)] hover:border-[var(--border-default)] hover:bg-[var(--bg-hover)]",
        className
      )}
    >
      {children}
    </div>
  );
}

// ─── Section Header (Notion editorial style, responsive without clipping) ──

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  subtitle,
  badge,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn("flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5", className)}>
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <h2 className="text-[18px] sm:text-[20px] font-semibold text-[var(--text-primary)] tracking-tight">
          {title}
        </h2>
        {badge}
        {subtitle && (
          <span className="text-[13px] sm:text-[14px] text-[var(--text-secondary)]">
            {subtitle}
          </span>
        )}
      </div>
      {action && <div className="shrink-0 self-start sm:self-auto">{action}</div>}
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 py-10 px-4 text-center rounded-[var(--radius-lg)] border border-dashed border-[var(--border-subtle)]",
        className
      )}
    >
      {icon && (
        <div className="text-[var(--text-tertiary)] text-2xl mb-1">
          {icon}
        </div>
      )}
      <p className="text-[15px] sm:text-[16px] font-semibold text-[var(--text-primary)]">
        {title}
      </p>
      {description && (
        <p className="text-[13px] sm:text-[14px] text-[var(--text-secondary)] max-w-md">
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// ─── Status Badges ────────────────────────────────────────────────

const workStatusConfig: Record<
  WorkItemStatus,
  { label: string; variant: BadgeVariant }
> = {
  todo: { label: "To Do", variant: "todo" },
  in_progress: { label: "In Progress", variant: "inprogress" },
  in_review: { label: "In Review", variant: "review" },
  done: { label: "Done", variant: "done" },
  blocked: { label: "Blocked", variant: "blocked" },
  cancelled: { label: "Cancelled", variant: "cancelled" },
};

export function WorkStatusBadge({ status }: { status: WorkItemStatus }) {
  const config = workStatusConfig[status];
  return (
    <Badge variant={config.variant} dot>
      {config.label}
    </Badge>
  );
}

const submissionStatusConfig: Record<
  SubmissionStatus,
  { label: string; variant: BadgeVariant }
> = {
  submitted: { label: "Submitted", variant: "default" },
  under_review: { label: "Under Review", variant: "review" },
  needs_information: { label: "Needs Info", variant: "warning" },
  accepted: { label: "Accepted", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" },
  deferred: { label: "Deferred", variant: "cancelled" },
  withdrawn: { label: "Withdrawn", variant: "cancelled" },
};

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  const config = submissionStatusConfig[status] || { label: status, variant: "default" };
  return (
    <Badge variant={config.variant} dot>
      {config.label}
    </Badge>
  );
}

const priorityConfig: Record<
  WorkItemPriority,
  { label: string; color: string; icon: React.ComponentType<{ className?: string }> }
> = {
  urgent: { label: "Urgent", color: "var(--semantic-blocked-fg)", icon: AlertCircle },
  high: { label: "High", color: "var(--semantic-warning-fg)", icon: ArrowUp },
  medium: { label: "Medium", color: "var(--semantic-info-fg)", icon: Minus },
  low: { label: "Low", color: "var(--text-tertiary)", icon: ArrowDown },
};

export function PriorityIndicator({
  priority,
}: {
  priority: WorkItemPriority;
}) {
  const config = priorityConfig[priority];
  const IconComponent = config.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap shrink-0"
      style={{ color: config.color }}
      title={`Priority: ${config.label}`}
    >
      <IconComponent className="w-3 h-3 stroke-[2] shrink-0" />
      <span>{config.label}</span>
    </span>
  );
}

const projectStatusConfig: Record<
  ProjectStatus,
  { label: string; variant: BadgeVariant }
> = {
  planning: { label: "Planning", variant: "default" },
  active: { label: "Active", variant: "success" },
  paused: { label: "Paused", variant: "warning" },
  completed: { label: "Completed", variant: "info" },
  archived: { label: "Archived", variant: "cancelled" },
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const config = projectStatusConfig[status];
  return (
    <Badge variant={config.variant} dot>
      {config.label}
    </Badge>
  );
}

// ─── Health Indicator ─────────────────────────────────────────────

const healthConfig: Record<
  string,
  { label: string; className: string; dotClass: string }
> = {
  "on-track": {
    label: "On Track",
    className: "text-[var(--semantic-success-fg)] bg-[var(--semantic-success-bg)] border-[var(--semantic-success-border)]",
    dotClass: "bg-[var(--semantic-success-icon)]",
  },
  "at-risk": {
    label: "At Risk",
    className: "text-[var(--semantic-warning-fg)] bg-[var(--semantic-warning-bg)] border-[var(--semantic-warning-border)]",
    dotClass: "bg-[var(--semantic-warning-icon)]",
  },
  blocked: {
    label: "Blocked",
    className: "text-[var(--semantic-blocked-fg)] bg-[var(--semantic-blocked-bg)] border-[var(--semantic-blocked-border)]",
    dotClass: "bg-[var(--semantic-blocked-icon)]",
  },
  unknown: {
    label: "Unknown",
    className: "text-[var(--semantic-neutral-fg)] bg-[var(--semantic-neutral-bg)] border-[var(--semantic-neutral-border)]",
    dotClass: "bg-[var(--semantic-neutral-icon)]",
  },
};

export function HealthIndicator({
  status,
}: {
  status: ProjectHealth["overallStatus"];
}) {
  const config = healthConfig[status] ?? healthConfig.unknown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border select-none whitespace-nowrap shrink-0 leading-none",
        config.className
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", config.dotClass)} />
      {config.label}
    </span>
  );
}

// ─── Visibility Indicator ─────────────────────────────────────────

const visibilityConfig: Record<
  Visibility,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  private: { label: "Private", icon: Lock, color: "var(--text-tertiary)" },
  project: { label: "Project", icon: Users, color: "var(--info)" },
  company: { label: "Company", icon: Building2, color: "var(--success)" },
};

export function VisibilityIndicator({ visibility }: { visibility: Visibility }) {
  const config = visibilityConfig[visibility];
  const IconComponent = config.icon;
  return (
    <span
      className="inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap shrink-0"
      style={{ color: config.color }}
      title={`Visible to: ${config.label}`}
    >
      <IconComponent className="w-3 h-3 stroke-[1.75] shrink-0" />
      <span>{config.label}</span>
    </span>
  );
}

// ─── Project Icon Renderer (Monochrome Lucide) ────────────────────

export function ProjectIcon({
  name,
  className = "w-4 h-4",
}: {
  name?: string;
  className?: string;
}) {
  switch (name) {
    case "BookOpen":
      return <BookOpen className={className} />;
    case "Zap":
      return <Zap className={className} />;
    case "ShoppingBag":
      return <ShoppingBag className={className} />;
    case "Layers":
      return <Layers className={className} />;
    default:
      return <Folder className={className} />;
  }
}

// ─── Metric Freshness ─────────────────────────────────────────────

const freshnessConfig: Record<
  MetricFreshness,
  { label: string; color: string }
> = {
  fresh: { label: "Up to date", color: "var(--text-secondary)" },
  stale: { label: "Stale data", color: "var(--text-tertiary)" },
  unavailable: { label: "Unavailable", color: "var(--text-tertiary)" },
};

export function FreshnessIndicator({
  freshness,
}: {
  freshness: MetricFreshness;
}) {
  const config = freshnessConfig[freshness];
  return (
    <span
      className="inline-flex items-center gap-1 text-[11px] whitespace-nowrap shrink-0"
      style={{ color: config.color }}
      title={config.label}
    >
      <span
        className="w-1 h-1 rounded-full shrink-0"
        style={{ backgroundColor: config.color }}
      />
      <span>{config.label}</span>
    </span>
  );
}

// ─── Tooltip Wrapper ─────────────────────────────────────────────

interface TooltipProps {
  children: React.ReactNode;
  label: string;
  className?: string;
}

export function Tooltip({ children, label, className }: TooltipProps) {
  return (
    <span className={cn("relative group inline-flex", className)}>
      {children}
      <span
        className={cn(
          "absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5",
          "px-2 py-0.5 rounded-[var(--radius-sm)]",
          "bg-[var(--bg-surface-elevated)] border border-[var(--border-default)] shadow-[var(--shadow-md)]",
          "text-[11px] text-[var(--text-primary)] whitespace-nowrap",
          "opacity-0 group-hover:opacity-100 pointer-events-none",
          "transition-opacity duration-[var(--duration-fast)] z-50"
        )}
        role="tooltip"
      >
        {label}
      </span>
    </span>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────

export function Skeleton({
  className,
  width,
  height,
}: {
  className?: string;
  width?: string | number;
  height?: string | number;
}) {
  return (
    <span
      className={cn("block rounded-[var(--radius-sm)] bg-[var(--bg-hover)] animate-pulse", className)}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
