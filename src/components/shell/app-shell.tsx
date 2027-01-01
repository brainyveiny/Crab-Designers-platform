"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { Sidebar } from "@/components/navigation/sidebar";
import { CommandPalette } from "@/components/navigation/command-palette";
import type { User, Project, Venture } from "@/types";

interface AppShellProps {
  children: React.ReactNode;
  currentUser: User;
  projects?: Project[];
  ventures?: Venture[];
  activeVentureId?: string | null;
}

// Intercept browser extension attribute hydration warnings (e.g. Bitdefender bis_skin_checked)
if (typeof window !== "undefined") {
  const origConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    const text = args
      .map((a) => (typeof a === "string" ? a : a instanceof Error ? a.message : ""))
      .join(" ");
    if (
      text.includes("bis_skin_checked") ||
      text.includes("bis_register") ||
      text.includes("__processed_")
    ) {
      return;
    }
    origConsoleError(...args);
  };
}

export function AppShell({
  children,
  currentUser,
  projects = [],
  ventures = [],
  activeVentureId,
}: AppShellProps) {
  const [commandOpen, setCommandOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Global ⌘K keyboard shortcut
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault();
      setCommandOpen((prev) => !prev);
    }
    if (e.key === "Escape") {
      if (commandOpen) setCommandOpen(false);
      if (mobileMenuOpen) setMobileMenuOpen(false);
    }
  }, [commandOpen, mobileMenuOpen]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Sync theme & reduce-transparency preferences from user preferences or localStorage
  useEffect(() => {
    try {
      const storedTheme = localStorage.getItem("crab_theme") || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
      const storedTransparency = localStorage.getItem("crab_reduce_transparency") ?? String(currentUser.preferences?.reduceTransparency ?? false);

      document.documentElement.setAttribute("data-theme", storedTheme);
      document.documentElement.setAttribute("data-reduce-transparency", storedTransparency);
    } catch {
      // Ignore if localStorage unavailable
    }
  }, [currentUser.preferences]);

  return (
    <div className="flex h-full w-full overflow-hidden bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex h-full shrink-0">
        <Suspense fallback={<div className="w-[var(--sidebar-width)] h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)]" />}>
          <Sidebar
            currentUser={currentUser}
            projects={projects}
            ventures={ventures}
            activeVentureId={activeVentureId}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
            onOpenCommand={() => setCommandOpen(true)}
          />
        </Suspense>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative flex-1 max-w-[280px] h-full shadow-2xl z-10 animate-slide-in-left">
            <Sidebar
              currentUser={currentUser}
              projects={projects}
              ventures={ventures}
              activeVentureId={activeVentureId}
              collapsed={false}
              isMobile={true}
              onCloseMobile={() => setMobileMenuOpen(false)}
              onOpenCommand={() => {
                setMobileMenuOpen(false);
                setCommandOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        {/* Mobile Top Bar */}
        <div className="md:hidden flex items-center justify-between px-4 h-[var(--header-height)] shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)]">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-1.5 -ml-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            aria-label="Open menu"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <div className="w-5 h-5 rounded-[var(--radius-sm)] flex items-center justify-center bg-[var(--bg-hover)] border border-[var(--border-subtle)] shrink-0">
              <svg className="w-3 h-3 text-[var(--text-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                <circle cx="12" cy="12" r="4" />
              </svg>
            </div>
            <span className="text-[13px] font-semibold tracking-tight text-[var(--text-primary)] truncate">
              Crab Designer Platform
            </span>
          </div>

          <button
            onClick={() => setCommandOpen(true)}
            className="p-1.5 -mr-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            aria-label="Search"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="7" cy="7" r="4.5" />
              <line x1="10.5" y1="10.5" x2="14.5" y2="14.5" />
            </svg>
          </button>
        </div>

        {/* Dynamic Page Content */}
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          {children}
        </div>
      </div>

      {/* Command Palette */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        projects={projects}
      />
    </div>
  );
}
