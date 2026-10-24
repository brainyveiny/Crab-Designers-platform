import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { AccessDenied } from "@/components/ui/access-denied";
import { Button, Avatar } from "@/components/ui/primitives";
import { RoleBadge, StatusBadge } from "@/components/ui/role-badge";
import { Plus } from "lucide-react";
import { getShellContext } from "@/lib/server/shell-context";
import { getOrganizationMembers } from "@/lib/server/organization";
import type { User } from "@/types";

export const metadata = {
  title: "People & Teams — Crab Designer Platform",
};

export default async function TeamPage() {
  const { currentUser, ventures, isCreator } = await getShellContext();

  if (isCreator) {
    return (
      <AppShell currentUser={currentUser} ventures={ventures}>
        <AccessDenied
          title="Team Directory Restricted"
          message="The internal organization directory is restricted to Crab personnel."
          actionHref="/"
          actionLabel="Return to Company Pulse"
        />
      </AppShell>
    );
  }

  let members: User[] = [];
  try {
    members = await getOrganizationMembers();
  } catch {
    members = [currentUser];
  }

  return (
    <AppShell currentUser={currentUser} ventures={ventures}>
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        <Header
          title="People & Teams"
          subtitle="Organization members, governance roles, and venture assignments."
          actions={
            <Link href="/settings">
              <Button variant="secondary" size="md" icon={<Plus className="w-4 h-4" />}>
                Invite Member
              </Button>
            </Link>
          }
        />

        <div className="w-full flex-1 overflow-y-auto">
          <div className="w-full max-w-7xl mx-auto p-6 lg:p-10 space-y-6">
          {/* Organization Boundary Explainer */}
          <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-secondary)] space-y-1">
            <span className="font-semibold text-[var(--text-primary)]">
              Venture Membership vs Organization Membership:
            </span>
            <p className="text-[var(--text-tertiary)] leading-relaxed">
              Organization membership establishes tenant access, but does not automatically grant access to every venture or creator project.
              Venture memberships and resource access are explicitly governed per initiative.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Members Directory ({members.length})
            </h3>

            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] overflow-hidden shadow-xs">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={member.name} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                          {member.name}
                        </span>
                        <RoleBadge role={member.role} />
                      </div>
                      <p className="text-[11.5px] text-[var(--text-tertiary)] mt-0.5 truncate">
                        {member.email}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <StatusBadge status={member.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
