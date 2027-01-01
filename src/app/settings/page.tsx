"use client";

import { useState, useEffect, useSyncExternalStore, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { Avatar, Badge, SectionHeader } from "@/components/ui/primitives";
import { TeamManagement } from "@/components/settings/team-management";
import {
  getOrganizationMembersAction,
  getPendingInvitationsAction,
  getVenturesAction,
} from "@/app/settings/actions";
import { cn } from "@/lib/utils";
import { PROTOTYPE_CURRENT_USER, PROTOTYPE_USERS } from "@/lib/prototype-data";
import type { User, Invitation, Venture } from "@/types";
import { Sliders, Users } from "lucide-react";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getThemeSnapshot(): string {
  if (typeof window === "undefined") return "dark";
  return localStorage.getItem("crab_theme") || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
}

function getTransparencySnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("crab_reduce_transparency") === "true";
}

function getMotionSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("crab_reduce_motion") === "true";
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="h-full w-full bg-[var(--bg-base)]" />}>
      <SettingsContent />
    </Suspense>
  );
}

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") === "team" ? "team" : "preferences";

  const [members, setMembers] = useState<User[]>(PROTOTYPE_USERS);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [ventures, setVentures] = useState<Venture[]>([]);

  const user = PROTOTYPE_CURRENT_USER;

  const theme = useSyncExternalStore(subscribe, getThemeSnapshot, () => "dark");
  const reduceTransparency = useSyncExternalStore(subscribe, getTransparencySnapshot, () => false);
  const reduceMotion = useSyncExternalStore(subscribe, getMotionSnapshot, () => false);

  // Load live organization data
  useEffect(() => {
    async function loadOrgData() {
      try {
        const [membersRes, invitesRes, venturesRes] = await Promise.all([
          getOrganizationMembersAction(),
          getPendingInvitationsAction(),
          getVenturesAction(),
        ]);
        if (membersRes.success && membersRes.data && membersRes.data.length > 0) {
          setMembers(membersRes.data);
        }
        if (invitesRes.success && invitesRes.data) {
          setInvitations(invitesRes.data);
        }
        if (venturesRes.success && venturesRes.data) {
          setVentures(venturesRes.data);
        }
      } catch {
        // Fallback to prototype
      }
    }
    loadOrgData();
  }, []);

  const handleTabChange = (tab: "preferences" | "team") => {
    if (tab === "team") {
      router.push("/settings?tab=team", { scroll: false });
    } else {
      router.push("/settings", { scroll: false });
    }
  };

  const handleThemeChange = (newTheme: string) => {
    try {
      localStorage.setItem("crab_theme", newTheme);
      document.documentElement.setAttribute("data-theme", newTheme);
      window.dispatchEvent(new Event("storage"));
    } catch {
      // Ignore
    }
  };

  const handleTransparencyToggle = () => {
    const nextVal = !reduceTransparency;
    try {
      localStorage.setItem("crab_reduce_transparency", String(nextVal));
      document.documentElement.setAttribute("data-reduce-transparency", String(nextVal));
      window.dispatchEvent(new Event("storage"));
    } catch {
      // Ignore
    }
  };

  const handleMotionToggle = () => {
    const nextVal = !reduceMotion;
    try {
      localStorage.setItem("crab_reduce_motion", String(nextVal));
      document.documentElement.setAttribute("data-reduce-motion", String(nextVal));
      window.dispatchEvent(new Event("storage"));
    } catch {
      // Ignore
    }
  };

  return (
    <AppShell currentUser={user} ventures={ventures}>
      <Header
        title="Settings"
        subtitle="Workspace preferences, personal configuration, and team governance"
      />

      {/* Settings Navigation Tabs */}
      <div className="px-6 lg:px-10 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="w-full max-w-4xl mx-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleTabChange("preferences")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2.5 text-[12px] font-medium border-b-2 transition-colors cursor-pointer",
              activeTab === "preferences"
                ? "border-[var(--brand)] text-[var(--text-primary)]"
                : "border-transparent text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
            )}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>General Preferences</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("team")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2.5 text-[12px] font-medium border-b-2 transition-colors cursor-pointer",
              activeTab === "team"
                ? "border-[var(--brand)] text-[var(--text-primary)]"
                : "border-transparent text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
            )}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Team & Organization</span>
          </button>
        </div>
      </div>

      <div className="w-full flex-1 overflow-y-auto p-6 lg:p-10">
        <div className="w-full max-w-4xl mx-auto space-y-8">
          {activeTab === "team" ? (
            <TeamManagement
              currentUser={user}
              initialMembers={members}
              initialInvitations={invitations}
            />
          ) : (
            <>
              {/* 1. Profile Section */}
              <section className="space-y-4">
                <SectionHeader title="Profile" />

                <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-sm space-y-4">
                  <div className="flex items-center gap-4">
                    <Avatar name={user.name} size="lg" />
                    <div>
                      <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                        {user.name}
                      </h3>
                      <p className="text-[12px] text-[var(--text-secondary)]">
                        {user.email}
                      </p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--bg-hover)] text-[var(--text-secondary)] capitalize border border-[var(--border-subtle)]">
                        {user.role}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <SettingField label="Display Name" value={user.name} />
                    <SettingField label="Email" value={user.email} />
                    <SettingField label="Timezone" value={user.timezone} />
                    <SettingField label="Role" value={user.role} />
                  </div>
                </div>
              </section>

              {/* 2. Appearance & Depth */}
              <section className="space-y-4">
                <SectionHeader
                  title="Appearance & Accessibility"
                  subtitle="Material depth, color palette, and contrast controls"
                />

                <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-sm divide-y divide-[var(--border-subtle)]">
                  {/* Theme Switcher */}
                  <div className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[13px] font-medium text-[var(--text-primary)]">
                        Theme
                      </p>
                      <p className="text-[12px] text-[var(--text-tertiary)]">
                        Select your preferred visual environment.
                      </p>
                    </div>

                    <div className="flex items-center gap-1 p-1 rounded-[var(--radius-md)] bg-[var(--bg-base)] border border-[var(--border-subtle)]">
                      {["dark", "light"].map((t) => (
                        <button
                          key={t}
                          onClick={() => handleThemeChange(t)}
                          className={cn(
                            "px-3 py-1 rounded-[var(--radius-sm)] text-[12px] font-medium capitalize transition-all cursor-pointer",
                            theme === t
                              ? "bg-[var(--text-primary)] text-[var(--text-inverse)] shadow-xs"
                              : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
                          )}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Reduce Transparency Toggle */}
                  <div className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[13px] font-medium text-[var(--text-primary)]">
                        Reduce Transparency
                      </p>
                      <p className="text-[12px] text-[var(--text-tertiary)]">
                        Replaces frosted glass and blur effects with solid high-contrast surfaces.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleTransparencyToggle}
                      className={cn(
                        "w-10 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0",
                        reduceTransparency ? "bg-[var(--brand)]" : "bg-[var(--bg-hover)] border border-[var(--border-subtle)]"
                      )}
                      aria-pressed={reduceTransparency}
                    >
                      <span
                        className={cn(
                          "bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-spring",
                          reduceTransparency ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>

                  {/* Reduce Motion Toggle */}
                  <div className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[13px] font-medium text-[var(--text-primary)]">
                        Reduce Motion
                      </p>
                      <p className="text-[12px] text-[var(--text-tertiary)]">
                        Disables interface transitions and animated effects.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleMotionToggle}
                      className={cn(
                        "w-10 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0",
                        reduceMotion ? "bg-[var(--brand)]" : "bg-[var(--bg-hover)] border border-[var(--border-subtle)]"
                      )}
                      aria-pressed={reduceMotion}
                    >
                      <span
                        className={cn(
                          "bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-spring",
                          reduceMotion ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>
                </div>
              </section>

              {/* 3. Privacy Defaults */}
              <section className="space-y-4">
                <SectionHeader
                  title="Privacy & Permission Model"
                  subtitle="Default visibility for thoughts, notes, and records"
                />

                <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[13px] font-medium text-[var(--text-primary)]">
                        Default Entry Visibility
                      </p>
                      <p className="text-[12px] text-[var(--text-tertiary)]">
                        All drafts and private entries remain strictly isolated by default.
                      </p>
                    </div>
                    <Badge variant="default">Private</Badge>
                  </div>
                  <p className="text-[11px] text-[var(--text-tertiary)] pt-2 border-t border-[var(--border-subtle)] leading-relaxed">
                    Publishing to team, project, or company visibility requires an explicit action in accordance with Crab Designer Platform privacy policy.
                  </p>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function SettingField({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)]">
      <p className="text-[11px] text-[var(--text-tertiary)]">{label}</p>
      <p className="text-[13px] font-medium text-[var(--text-primary)] mt-0.5 truncate">
        {value}
      </p>
    </div>
  );
}
