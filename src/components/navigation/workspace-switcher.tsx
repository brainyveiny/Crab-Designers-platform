"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import type { User, Venture } from "@/types";
import { RoleBadge } from "@/components/ui/role-badge";
import {
  Building2,
  Check,
  ChevronDown,
  Layers,
  Users,
  Settings,
} from "lucide-react";

interface WorkspaceSwitcherProps {
  currentUser: User;
  organizationName?: string;
  ventures?: Venture[];
  activeVentureId?: string | null;
  collapsed?: boolean;
  onCloseMobile?: () => void;
}

export function WorkspaceSwitcher({
  currentUser,
  organizationName = "Crab Inc.",
  ventures = [],
  activeVentureId,
  collapsed = false,
  onCloseMobile,
}: WorkspaceSwitcherProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeVenture = ventures.find((v) => v.id === activeVentureId);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const canManageOrg = ["founder", "admin"].includes(currentUser.role);

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Switcher Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="true"
        title={`${organizationName} — ${activeVenture ? activeVenture.name : "All Ventures"}`}
        className={cn(
          "w-full flex items-center justify-between gap-2 p-1.5 rounded-[var(--radius-sm)]",
          "hover:bg-[var(--bg-hover)] text-left transition-colors duration-[var(--duration-fast)] group cursor-pointer",
          open && "bg-[var(--bg-hover)]"
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 rounded-[var(--radius-sm)] flex items-center justify-center shrink-0 bg-[var(--bg-hover)] border border-[var(--border-subtle)] group-hover:border-[var(--border-default)] transition-colors">
            <Building2 className="w-3.5 h-3.5 text-[var(--text-primary)]" />
          </div>

          {!collapsed && (
            <div className="flex flex-col min-w-0 text-left">
              <span className="text-[13px] font-semibold text-[var(--text-primary)] leading-tight tracking-tight truncate">
                {organizationName}
              </span>
              <span className="text-[11px] text-[var(--text-secondary)] leading-none mt-0.5 truncate font-medium">
                {activeVenture ? activeVenture.name : "All Ventures"}
              </span>
            </div>
          )}
        </div>

        {!collapsed && (
          <ChevronDown
            className={cn(
              "w-3.5 h-3.5 text-[var(--text-tertiary)] shrink-0 transition-transform duration-200",
              open && "rotate-180 text-[var(--text-primary)]"
            )}
          />
        )}
      </button>

      {/* Dropdown Popover */}
      {open && (
        <div
          role="menu"
          aria-orientation="vertical"
          className={cn(
            "absolute top-full left-0 mt-1 z-50 w-72 rounded-[var(--radius-md)]",
            "bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl",
            "p-1.5 space-y-1 text-[12px] animate-scale-in"
          )}
        >
          {/* Org Header & User Role */}
          <div className="px-2.5 py-2 border-b border-[var(--border-subtle)] space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[13px] text-[var(--text-primary)] truncate">
                {organizationName}
              </span>
              <RoleBadge role={currentUser.role} />
            </div>
            <p className="text-[11px] text-[var(--text-tertiary)] truncate">
              {currentUser.email}
            </p>
          </div>

          {/* Context Options */}
          <div className="pt-1 space-y-0.5">
            <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
              Venture Scope
            </div>

            {/* All Ventures / Portfolio View */}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                if (onCloseMobile) onCloseMobile();
                router.push("/projects");
              }}
              className={cn(
                "w-full flex items-center justify-between px-2.5 py-1.5 rounded-[var(--radius-sm)]",
                "text-left transition-colors cursor-pointer",
                !activeVentureId
                  ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-medium"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Layers className="w-3.5 h-3.5 shrink-0 text-[var(--text-tertiary)]" />
                <span className="truncate">All Ventures (Portfolio)</span>
              </div>
              {!activeVentureId && <Check className="w-3.5 h-3.5 text-[var(--brand)] shrink-0" />}
            </button>

            {/* Ventures List */}
            {ventures.length === 0 ? (
              <div className="px-3 py-2 text-[11px] text-[var(--text-tertiary)] italic">
                No active ventures in organization.
              </div>
            ) : (
              ventures.map((venture) => {
                const isSelected = activeVentureId === venture.id;
                return (
                  <button
                    key={venture.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      if (onCloseMobile) onCloseMobile();
                      router.push(`/projects?ventureId=${venture.id}`);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between px-2.5 py-1.5 rounded-[var(--radius-sm)]",
                      "text-left transition-colors cursor-pointer",
                      isSelected
                        ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-medium"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-tertiary)] shrink-0" />
                      <span className="truncate text-[12px]">{venture.name}</span>
                      <span className="text-[10px] px-1 py-0.2 rounded bg-[var(--bg-hover)] text-[var(--text-tertiary)] border border-[var(--border-subtle)] capitalize shrink-0">
                        {venture.status}
                      </span>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[var(--brand)] shrink-0 ml-1" />}
                  </button>
                );
              })
            )}
          </div>

          {/* Quick Admin Actions */}
          {canManageOrg && (
            <div className="pt-1 border-t border-[var(--border-subtle)] space-y-0.5">
              <Link
                href="/settings?tab=team"
                onClick={() => {
                  setOpen(false);
                  if (onCloseMobile) onCloseMobile();
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-[var(--radius-sm)] text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                <span>Team & Members</span>
              </Link>
              <Link
                href="/settings"
                onClick={() => {
                  setOpen(false);
                  if (onCloseMobile) onCloseMobile();
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-[var(--radius-sm)] text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                <span>Organization Settings</span>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
