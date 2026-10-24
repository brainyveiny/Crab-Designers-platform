"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { cn, truncate } from "@/lib/utils";
import type { Project } from "@/types";
import { ProjectIcon } from "@/components/ui/primitives";
import {
  Home,
  Folder,
  Activity,
  BookOpen,
  Settings,
  Lock,
  Megaphone,
  CheckSquare,
} from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  href?: string;
  action?: () => void;
  category: string;
  keywords?: string[];
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  projects?: Project[];
}

export function CommandPalette({ open, onClose, projects = [] }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleClose = useCallback(() => {
    setQuery("");
    setSelectedIndex(0);
    onClose();
  }, [onClose]);

  const executeCommand = (cmd: CommandItem) => {
    handleClose();
    if (cmd.href) {
      router.push(cmd.href);
    } else if (cmd.action) {
      cmd.action();
    }
  };

  const defaultProjectId =
    projects.find((p) => p.id === "prj_crabdesign")?.id ||
    projects[0]?.id ||
    "prj_crabdesign";

  // Build command list
  const staticCommands: CommandItem[] = [
    {
      id: "go-home",
      label: "Go to Home",
      icon: <Home className="w-3.5 h-3.5" />,
      href: "/",
      category: "Navigation",
      keywords: ["home", "dashboard", "command center"],
    },
    {
      id: "go-projects",
      label: "Go to Projects",
      icon: <Folder className="w-3.5 h-3.5" />,
      href: "/projects",
      category: "Navigation",
      keywords: ["projects", "registry"],
    },
    {
      id: "go-activity",
      label: "Go to Activity",
      icon: <Activity className="w-3.5 h-3.5" />,
      href: "/activity",
      category: "Navigation",
      keywords: ["activity", "timeline", "events"],
    },
    {
      id: "go-knowledge",
      label: "Go to Knowledge",
      icon: <BookOpen className="w-3.5 h-3.5" />,
      href: "/knowledge",
      category: "Navigation",
      keywords: ["knowledge", "research", "decisions"],
    },
    {
      id: "go-settings",
      label: "Go to Settings",
      icon: <Settings className="w-3.5 h-3.5" />,
      href: "/settings",
      category: "Navigation",
      keywords: ["settings", "preferences", "profile"],
    },
    {
      id: "new-note",
      label: "New Private Note",
      icon: <Lock className="w-3.5 h-3.5" />,
      href: `/projects/${defaultProjectId}?tab=notes`,
      category: "Create",
      keywords: ["note", "create", "write"],
    },
    {
      id: "new-update",
      label: "New Shared Update",
      icon: <Megaphone className="w-3.5 h-3.5" />,
      href: `/projects/${defaultProjectId}?tab=updates`,
      category: "Create",
      keywords: ["update", "share", "publish"],
    },
    {
      id: "new-task",
      label: "New Work Item",
      icon: <CheckSquare className="w-3.5 h-3.5" />,
      href: `/projects/${defaultProjectId}?tab=work&action=new`,
      category: "Create",
      keywords: ["task", "work", "item", "create"],
    },
  ];

  const projectCommands: CommandItem[] = projects.map((project) => ({
    id: `project-${project.id}`,
    label: project.name,
    icon: <ProjectIcon name={project.icon} className="w-3.5 h-3.5" />,
    description: truncate(project.purpose, 60),
    href: `/projects/${project.id}`,
    category: "Projects",
    keywords: [project.name.toLowerCase(), "project"],
  }));

  const allCommands = [...staticCommands, ...projectCommands];

  // Filter by query
  const filteredCommands = query.trim()
    ? allCommands.filter((cmd) => {
        const q = query.toLowerCase();
        return (
          cmd.label.toLowerCase().includes(q) ||
          cmd.description?.toLowerCase().includes(q) ||
          cmd.keywords?.some((k) => k.includes(q))
        );
      })
    : allCommands;

  // Group by category
  const grouped = filteredCommands.reduce(
    (acc, cmd) => {
      if (!acc[cmd.category]) acc[cmd.category] = [];
      acc[cmd.category].push(cmd);
      return acc;
    },
    {} as Record<string, CommandItem[]>
  );

  const flatFiltered = filteredCommands;

  // Focus on open
  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, flatFiltered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const selected = flatFiltered[selectedIndex];
      if (selected) {
        executeCommand(selected);
      }
    } else if (e.key === "Escape") {
      handleClose();
    }
  };

  // Global keyboard shortcut
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (!open) {
          // Trigger open from parent — this component just receives the prop
        }
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, [open]);

  if (!open) return null;

  // Calculate global index offset for each group
  let globalIndex = 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" />

      {/* Palette */}
      <div
        className={cn(
          "relative w-full max-w-xl mx-4 rounded-[var(--radius-md)]",
          "bg-[var(--bg-surface-elevated)] border border-[var(--border-default)]",
          "shadow-xl",
          "animate-scale-in overflow-hidden"
        )}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-subtle)]">
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="text-[var(--text-tertiary)] shrink-0">
            <circle cx="6.5" cy="6.5" r="4" stroke="currentColor" strokeWidth="1.2"/>
            <line x1="9.5" y1="9.5" x2="13" y2="13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search or jump to…"
            className={cn(
              "flex-1 bg-transparent text-[14px] text-[var(--text-primary)]",
              "placeholder:text-[var(--text-placeholder)]",
              "outline-none border-none"
            )}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd
            className="text-[10px] text-[var(--text-tertiary)] bg-[var(--bg-active)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] cursor-pointer"
            onClick={handleClose}
          >
            esc
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[400px] overflow-y-auto py-2">
          {Object.keys(grouped).length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-[13px] text-[var(--text-tertiary)]">
                No results for &ldquo;{query}&rdquo;
              </p>
            </div>
          ) : (
            Object.entries(grouped).map(([category, items]) => (
              <div key={category}>
                <div className="px-4 py-1.5">
                  <span className="text-[11px] font-medium text-[var(--text-tertiary)]">
                    {category}
                  </span>
                </div>
                {items.map((item) => {
                  const itemIndex = globalIndex++;
                  const isSelected = itemIndex === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      onClick={() => executeCommand(item)}
                      onMouseEnter={() => setSelectedIndex(itemIndex)}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-2.5",
                        "text-left transition-colors duration-[var(--duration-fast)]",
                        "cursor-pointer",
                        isSelected
                          ? "bg-[var(--bg-active)]"
                          : "hover:bg-[var(--bg-hover)]"
                      )}
                    >
                      {item.icon && (
                        <span className="shrink-0 w-5 flex items-center justify-center text-[var(--text-tertiary)]">
                          {item.icon}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] text-[var(--text-primary)] truncate">
                          {item.label}
                        </p>
                        {item.description && (
                          <p className="text-[11px] text-[var(--text-tertiary)] truncate mt-0.5">
                            {item.description}
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <kbd className="text-[10px] text-[var(--text-tertiary)] bg-[var(--bg-card)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] shrink-0">
                          ↵
                        </kbd>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-[var(--border-subtle)] flex items-center gap-4">
          <span className="text-[10px] text-[var(--text-tertiary)]">
            <kbd className="bg-[var(--bg-active)] px-1 rounded border border-[var(--border-subtle)]">↑↓</kbd>
            {" "}navigate
          </span>
          <span className="text-[10px] text-[var(--text-tertiary)]">
            <kbd className="bg-[var(--bg-active)] px-1 rounded border border-[var(--border-subtle)]">↵</kbd>
            {" "}select
          </span>
          <span className="text-[10px] text-[var(--text-tertiary)]">
            <kbd className="bg-[var(--bg-active)] px-1 rounded border border-[var(--border-subtle)]">esc</kbd>
            {" "}close
          </span>
        </div>
      </div>
    </div>
  );
}
