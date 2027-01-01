"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn, initials, avatarColor } from "@/lib/utils";
import type { User, Project, Venture } from "@/types";
import { ProjectIcon } from "@/components/ui/primitives";
import { WorkspaceSwitcher } from "@/components/navigation/workspace-switcher";

// ─── Nav items config ─────────────────────────────────────────────

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: number;
}

// Crisp Linear-inspired SVG icons
const Icons = {
  Home: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 6.5L8 2.2L13.5 6.5V13.2C13.5 13.6 13.1 14 12.7 14H3.3C2.9 14 2.5 13.6 2.5 13.2V6.5Z" />
      <path d="M6 14V8.5H10V14" />
    </svg>
  ),
  Folders: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 4.5C2 3.95 2.45 3.5 3 3.5H6.2L7.8 5.2H13C13.55 5.2 14 5.65 14 6.2V12C14 12.55 13.55 13 13 13H3C2.45 13 2 12.55 2 12V4.5Z" />
    </svg>
  ),
  Activity: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="1.5,8.5 4.5,5.5 7.5,9.5 11,4.5 14.5,8" />
    </svg>
  ),
  Book: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 3C2.5 2.45 2.95 2 3.5 2H12.5C13.05 2 13.5 2.45 13.5 3V13C13.5 13.55 13.05 14 12.5 14H3.5C2.95 14 2.5 13.55 2.5 13V3Z" />
      <path d="M5 5.5H11M5 8H11M5 10.5H8.5" />
    </svg>
  ),
  Search: () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7" cy="7" r="4.5" />
      <line x1="10.5" y1="10.5" x2="14.5" y2="14.5" />
    </svg>
  ),
  Settings: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="2.5" />
      <path d="M8 1.5V3M8 13V14.5M2.5 8H1M15 8H13.5M3.8 3.8L2.7 2.7M13.3 13.3L12.2 12.2M12.2 3.8L13.3 2.7M2.7 13.3L3.8 12.2" />
    </svg>
  ),
  ChevronRight: () => (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3.5L10.5 8L6 12.5" />
    </svg>
  ),
  ChevronDown: () => (
    <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 6L8 10.5L12.5 6" />
    </svg>
  ),
  Plus: () => (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2.5V13.5M2.5 8H13.5" />
    </svg>
  ),
  SidebarCollapse: () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2.5" width="12" height="11" rx="2" />
      <path d="M6 2.5V13.5" />
    </svg>
  ),
  Sun: () => (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.5V3M8 13V14.5M2.5 8H1M15 8H13.5M3.8 3.8L2.7 2.7M13.3 13.3L12.2 12.2M12.2 3.8L13.3 2.7M2.7 13.3L3.8 12.2" />
    </svg>
  ),
  Moon: () => (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13.5 9.5C12.8 9.8 12 10 11.2 10C7.3 10 4.2 6.9 4.2 3C4.2 2.2 4.4 1.4 4.7 0.7C2 1.6 0.2 4.2 0.2 7.2C0.2 11.2 3.4 14.5 7.5 14.5C10.5 14.5 13.1 12.7 13.5 9.5Z" />
    </svg>
  ),
  Inbox: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="14,9 10,9 9,11 7,11 6,9 2,9" />
      <path d="M2.5 9L2 3.5C2 3.2 2.2 3 2.5 3H13.5C13.8 3 14 3.2 14 3.5L13.5 9" />
      <path d="M2.5 9H13.5V13C13.5 13.5 13 14 12.5 14H3.5C3 14 2.5 13.5 2.5 13V9Z" />
    </svg>
  ),
  Review: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2H10M3 4.5C3 3.7 3.7 3 4.5 3H11.5C12.3 3 13 3.7 13 4.5V13.5C13 14.3 12.3 15 11.5 15H4.5C3 14 2.5 13.5 2.5 13V4.5Z" />
      <path d="M5.5 8.5L7 10L10.5 6.5" />
    </svg>
  ),
  Pulse: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1.5 8.5H4L6 3.5L10 13.5L12 8.5H14.5" />
    </svg>
  ),
  Strategy: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="6" />
      <circle cx="8" cy="8" r="2" />
      <path d="M8 2V4M8 12V14M2 8H4M12 8H14" />
    </svg>
  ),
  Portfolio: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2.5" y="3.5" width="11" height="9" rx="1.5" />
      <path d="M5.5 3.5V2.5C5.5 2 6 1.5 6.5 1.5H9.5C10 1.5 10.5 2 10.5 2.5V3.5" />
      <path d="M2.5 7.5H13.5" />
    </svg>
  ),
  Engineering: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="5 5 2 8 5 11" />
      <polyline points="11 5 14 8 11 11" />
      <line x1="9.5" y1="3.5" x2="6.5" y2="12.5" />
    </svg>
  ),
  Team: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6" cy="5" r="2.5" />
      <path d="M1.5 13C1.5 10.8 3.5 9 6 9C8.5 9 10.5 10.8 10.5 13" />
      <path d="M11 4C11.8 4.6 12.5 5.5 12.5 6.5C12.5 7.5 11.8 8.4 11 9" />
      <path d="M11.5 10.5C13 11 14.5 12 14.5 13" />
    </svg>
  ),
  Finance: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6.5" cy="8" r="4.5" />
      <path d="M9.5 5C11.5 5.5 12.5 7 12.5 9C12.5 11 11 12.5 9 12.5" />
      <path d="M6.5 6V10M5 7H8" />
    </svg>
  ),
  Integrations: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8H6M10 8H13M8 3V6M8 10V13" />
      <rect x="6" y="6" width="4" height="4" rx="1" />
    </svg>
  ),
};

// ─── Sidebar ──────────────────────────────────────────────────────

interface SidebarProps {
  currentUser: User;
  projects: Project[];
  ventures?: Venture[];
  activeVentureId?: string | null;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenCommand?: () => void;
  onCloseMobile?: () => void;
  isMobile?: boolean;
}

export function Sidebar({
  currentUser,
  projects,
  ventures = [],
  activeVentureId,
  collapsed = false,
  onToggleCollapse,
  onOpenCommand,
  onCloseMobile,
  isMobile = false,
}: SidebarProps) {
  const pathname = usePathname();

  const isCreator = currentUser.role === "creator";
  const canReview = ["founder", "admin", "manager", "member"].includes(currentUser.role);

  // ─── Definitive Information Architecture (9 Primary Sections) ───
  // Adaptive scoping: Creators only see authorized sections.
  const mainNav: NavItem[] = isCreator
    ? [
        { id: "pulse", label: "Company Pulse", href: "/", icon: <Icons.Pulse /> },
        { id: "submissions", label: "My Submissions", href: "/submissions", icon: <Icons.Inbox /> },
        { id: "projects", label: "Projects", href: "/projects", icon: <Icons.Folders /> },
        { id: "activity", label: "Activity", href: "/activity", icon: <Icons.Activity /> },
      ]
    : [
        { id: "today", label: "Today — Crab House", href: "/", icon: <Icons.Home /> },
        { id: "seniors", label: "Seniors room", href: "/seniors", icon: <Icons.Portfolio /> },
        { id: "tickets", label: "Tickets", href: "/tickets", icon: <Icons.Inbox /> },
        { id: "teams", label: "Teams", href: "/teams", icon: <Icons.Team /> },
        { id: "channels", label: "Channels", href: "/channels", icon: <Icons.Inbox /> },
        { id: "log", label: "Log", href: "/log", icon: <Icons.Activity /> },
      ];

  // Other HQ rooms stay available, quieter, until they are needed daily.
  const laterNav: NavItem[] = isCreator ? [] : [
    { id: "hq", label: "HQ Control", href: "/hq", icon: <Icons.Pulse /> },
    { id: "incidents", label: "Incidents & Releases", href: "/incidents", icon: <Icons.Activity /> },
    { id: "staff", label: "Staff & Backup", href: "/staff", icon: <Icons.Team /> },
    { id: "portfolio", label: "Portfolio", href: "/portfolio", icon: <Icons.Portfolio /> },
    { id: "finance", label: "Finance", href: "/finance", icon: <Icons.Finance /> },
    { id: "strategy", label: "Strategy", href: "/strategy", icon: <Icons.Strategy /> },
    { id: "engineering", label: "Engineering", href: "/engineering", icon: <Icons.Engineering /> },
    { id: "opportunities", label: "Opportunities", href: "/submissions", icon: <Icons.Inbox /> },
    ...(canReview ? [{ id: "review", label: "Review Queue", href: "/review", icon: <Icons.Review /> }] : []),
    { id: "team", label: "People", href: "/team", icon: <Icons.Team /> },
    { id: "integrations", label: "Integrations", href: "/integrations", icon: <Icons.Integrations /> },
  ];

  const bottomNav: NavItem[] = [
    { id: "settings", label: "Settings & Access", href: "/settings", icon: <Icons.Settings /> },
  ];

  const activeProjects = projects.filter((p) => p.status === "active").slice(0, 6);

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] select-none",
        "transition-[width] duration-[var(--duration-slow)] ease-[var(--ease-spring)]",
        collapsed && !isMobile ? "w-[56px]" : "w-[var(--sidebar-width)]"
      )}
    >
      {/* Brand & Workspace Switcher */}
      <div className="flex items-center justify-between px-2 h-[var(--header-height)] shrink-0 border-b border-[var(--border-subtle)] gap-1">
        <div className="min-w-0 flex-1">
          <WorkspaceSwitcher
            currentUser={currentUser}
            organizationName="Crab Inc."
            ventures={ventures}
            activeVentureId={activeVentureId}
            collapsed={collapsed && !isMobile}
            onCloseMobile={onCloseMobile}
          />
        </div>

        {!isMobile && onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1 rounded-[var(--radius-sm)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors shrink-0"
          >
            <Icons.SidebarCollapse />
          </button>
        )}
      </div>

      {/* Quick Search Trigger */}
      {(!collapsed || isMobile) && (
        <div className="px-2.5 pt-3 pb-1">
          <button
            onClick={onOpenCommand}
            className={cn(
              "w-full flex items-center gap-2 px-2.5 h-7 rounded-[var(--radius-sm)]",
              "bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] hover:border-[var(--border-default)] hover:bg-[var(--bg-hover)]",
              "text-[12px] text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]",
              "transition-all duration-[var(--duration-fast)] group cursor-pointer"
            )}
          >
            <Icons.Search />
            <span className="flex-1 text-left truncate text-[12px]">Jump to…</span>
            <kbd className="text-[10px] text-[var(--text-tertiary)] bg-[var(--bg-surface)] px-1 rounded border border-[var(--border-subtle)]">
              ⌘K
            </kbd>
          </button>
        </div>
      )}

      {/* Main Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
        {/* Main section */}
        <div className="space-y-0.5">
          {mainNav.map((item) => (
            <NavItemRow
              key={item.id}
              item={item}
              active={
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href)
              }
              collapsed={collapsed && !isMobile}
              onClick={onCloseMobile}
            />
          ))}
        </div>

        {laterNav.length > 0 && (!collapsed || isMobile) && (
          <div className="pt-2">
            <div className="px-2 mb-1 text-[11px] font-medium text-[var(--text-tertiary)]">More rooms · later</div>
            <div className="space-y-0.5 opacity-70">
              {laterNav.map((item) => (
                <NavItemRow key={item.id} item={item} active={pathname.startsWith(item.href)} collapsed={false} onClick={onCloseMobile} />
              ))}
            </div>
          </div>
        )}

        {/* Projects section */}
        {(!collapsed || isMobile) && activeProjects.length > 0 && (
          <div className="pt-2">
            <div className="flex items-center justify-between px-2 mb-1">
              <span className="text-[11px] font-medium text-[var(--text-tertiary)]">
                Projects
              </span>
              <Link
                href="/projects"
                onClick={onCloseMobile}
                className="p-0.5 rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                title="All projects"
              >
                <Icons.Plus />
              </Link>
            </div>
            <div className="space-y-0.5">
              {activeProjects.map((project) => {
                const isActive = pathname === `/projects/${project.id}`;
                return (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    onClick={onCloseMobile}
                    className={cn(
                      "flex items-center gap-2 px-2 h-7 rounded-[var(--radius-sm)] text-[12px]",
                      "transition-colors duration-[var(--duration-fast)] group relative",
                      isActive
                        ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-medium"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    <ProjectIcon
                      name={project.icon}
                      className="w-3.5 h-3.5 shrink-0 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)]"
                    />
                    <span className="flex-1 truncate">{project.name}</span>
                    {isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand)] shrink-0" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Bottom Nav / Settings */}
      <div className="px-2 py-1 border-t border-[var(--border-subtle)]">
        {bottomNav.map((item) => (
          <NavItemRow
            key={item.id}
            item={item}
            active={pathname.startsWith(item.href)}
            collapsed={collapsed && !isMobile}
            onClick={onCloseMobile}
          />
        ))}
      </div>

      {/* User Profile Footer */}
      <div className="p-2 border-t border-[var(--border-subtle)]">
        <UserProfile user={currentUser} collapsed={collapsed && !isMobile} />
      </div>
    </aside>
  );
}

// ─── Nav Item Row ─────────────────────────────────────────────────

function NavItemRow({
  item,
  active,
  collapsed,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={item.href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-2.5 px-2.5 rounded-[var(--radius-sm)]",
        "h-9 text-[13.5px] font-normal transition-colors duration-[var(--duration-fast)]",
        "relative group",
        active
          ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-semibold shadow-xs border border-[var(--border-subtle)]"
          : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]",
        collapsed && "justify-center px-0"
      )}
      title={collapsed ? item.label : undefined}
    >
      <span
        className={cn(
          "shrink-0 transition-colors",
          active ? "text-[var(--text-primary)]" : "text-[var(--text-tertiary)] group-hover:text-[var(--text-secondary)]"
        )}
      >
        {item.icon}
      </span>

      {!collapsed && (
        <>
          <span className="flex-1 truncate">{item.label}</span>
          {item.badge !== undefined && item.badge > 0 && (
            <span className="text-[10px] font-medium text-[var(--text-secondary)] bg-[var(--bg-surface-nested)] px-1.5 py-0.5 rounded-full border border-[var(--border-subtle)]">
              {item.badge}
            </span>
          )}
        </>
      )}
    </Link>
  );
}

// ─── User Profile Footer ──────────────────────────────────────────

function UserProfile({
  user,
  collapsed,
}: {
  user: User;
  collapsed: boolean;
}) {
  const color = avatarColor(user.name);
  const label = initials(user.name);

  return (
    <Link
      href="/settings"
      className={cn(
        "w-full flex items-center gap-2 px-2 py-1.5 rounded-[var(--radius-sm)]",
        "hover:bg-[var(--bg-hover)] transition-colors duration-[var(--duration-fast)] text-left",
        collapsed && "justify-center px-0"
      )}
      title={collapsed ? user.name : "Profile & Settings"}
    >
      <span
        className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold shrink-0 border border-white/[0.08]"
        style={{ background: color + "26", color }}
      >
        {label}
      </span>
      {!collapsed && (
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium text-[var(--text-primary)] truncate leading-tight">
            {user.name}
          </p>
          <p className="text-[10px] text-[var(--text-tertiary)] truncate leading-none mt-0.5 capitalize">
            {user.role}
          </p>
        </div>
      )}
    </Link>
  );
}

// ─── Top Header Bar (Editorial page header) ───────────────────────

interface HeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  compact?: boolean;
}

export function Header({
  title,
  subtitle,
  actions,
  breadcrumbs,
  compact = false,
}: HeaderProps) {
  if (compact) {
    return (
      <header className="px-6 lg:px-10 h-11 shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-base)] text-[12px] select-none w-full">
        <div className="w-full max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            {breadcrumbs && breadcrumbs.length > 0 && (
              <div className="flex items-center gap-1.5 text-[var(--text-tertiary)]">
                {breadcrumbs.map((crumb, i) => (
                  <span key={i} className="flex items-center gap-1.5">
                    {i > 0 && <span className="opacity-40">/</span>}
                    {crumb.href ? (
                      <Link
                        href={crumb.href}
                        className="hover:text-[var(--text-primary)] transition-colors"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="text-[var(--text-primary)] font-medium">
                        {crumb.label}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-baseline gap-2 min-w-0">
              <h1 className="text-[13px] font-semibold text-[var(--text-primary)] tracking-tight truncate">
                {title}
              </h1>
              {subtitle && (
                <span className="text-[11px] text-[var(--text-tertiary)] truncate hidden sm:inline">
                  {subtitle}
                </span>
              )}
            </div>
          </div>
          {actions && (
            <div className="flex items-center gap-2 shrink-0">{actions}</div>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className="px-6 lg:px-12 py-7 sm:py-9 border-b border-[var(--border-subtle)] shrink-0 bg-[var(--bg-base)] w-full">
      <div className="w-full max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px] text-[var(--text-tertiary)] mb-1.5 select-none">
              {breadcrumbs.map((crumb, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  {i > 0 && <span className="opacity-40">/</span>}
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="hover:text-[var(--text-primary)] transition-colors"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-[var(--text-primary)] font-medium">
                      {crumb.label}
                    </span>
                  )}
                </span>
              ))}
            </nav>
          )}
          <h1 className="text-[24px] sm:text-[28px] font-semibold text-[var(--text-primary)] tracking-tight leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[14px] sm:text-[15px] text-[var(--text-secondary)] leading-relaxed max-w-2xl text-natural">
              {subtitle}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
