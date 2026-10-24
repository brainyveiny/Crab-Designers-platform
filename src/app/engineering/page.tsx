import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { AccessDenied } from "@/components/ui/access-denied";
import { Card } from "@/components/ui/primitives";
import {
  GitCommit,
  GitPullRequest,
  ShieldAlert,
  Info,
} from "lucide-react";
import { getShellContext } from "@/lib/server/shell-context";
import { getProjects } from "@/lib/server/projects";
import {
  getRepositoryMappings,
  getEngineeringEvents,
  type GithubRepositoryMapping,
  type EngineeringEvent,
} from "@/lib/server/engineering";
import {
  getRepositoryCommits,
  type PaginatedCommitsResult,
} from "@/lib/server/github-commits";
import type { Project } from "@/types";
import { EngineeringClient } from "./engineering-client";

export const metadata = {
  title: "Engineering Traceability — Crab Designer Platform",
};

export default async function EngineeringPage() {
  const { currentUser, ventures, isCreator } = await getShellContext();

  if (isCreator) {
    return (
      <AppShell currentUser={currentUser} ventures={ventures}>
        <AccessDenied
          title="Internal Engineering Restricted"
          message="Repository traceability and engineering evidence modules are restricted to internal Crab personnel."
          actionHref="/"
          actionLabel="Return to Company Pulse"
        />
      </AppShell>
    );
  }

  let mappings: GithubRepositoryMapping[] = [];
  let events: EngineeringEvent[] = [];
  let projects: Project[] = [];
  let initialCommits: PaginatedCommitsResult | null = null;
  let defaultMappingId: string | null = null;

  try {
    mappings = await getRepositoryMappings();
    events = await getEngineeringEvents({ limit: 50 });
    projects = await getProjects();

    // Default to seniors-platform if available, else first mapping
    const seniorsMapping = mappings.find(
      (m) => m.repositoryName.toLowerCase().includes("seniors")
    );
    const targetMapping = seniorsMapping || mappings[0];

    if (targetMapping) {
      defaultMappingId = targetMapping.id;
      initialCommits = await getRepositoryCommits(targetMapping.id, { page: 1, pageSize: 20 });
    }
  } catch (err) {
    console.error("Failed to load engineering page data:", err);
  }

  const hasWebhookSecret = Boolean(process.env.GITHUB_WEBHOOK_SECRET);
  const canManage = ["founder", "admin"].includes(currentUser.role);

  return (
    <AppShell currentUser={currentUser} ventures={ventures}>
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        <Header
          title="Engineering Traceability"
          subtitle="Connecting software repository activity and verifiable development evidence to platform milestones."
        />

        <div className="w-full flex-1 overflow-y-auto">
          <div className="w-full max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
          {/* Interactive Engineering Workbench */}
          <EngineeringClient
            mappings={mappings}
            events={events}
            ventures={ventures}
            projects={projects}
            defaultMappingId={defaultMappingId}
            initialCommits={initialCommits}
            hasWebhookSecret={hasWebhookSecret}
            canManage={canManage}
          />

          {/* GitHub Integration Contract Specification */}
          <section className="space-y-4 pt-6 border-t border-[var(--border-subtle)]">
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
              GitHub Integration Readiness Specification
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card variant="default" padding="md" className="space-y-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--text-primary)]">
                  <GitCommit className="w-4 h-4 text-[var(--brand)]" />
                  <span>Repository Association</span>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                  Repositories are explicitly mapped to specific ventures and projects via database configuration.
                  Commits referencing work items (e.g. <code className="font-mono text-[11px] bg-[var(--bg-surface-nested)] px-1 py-0.5 rounded">fix: WI-104</code>)
                  are verified and appended to project audit trails.
                </p>
              </Card>

              <Card variant="default" padding="md" className="space-y-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--text-primary)]">
                  <GitPullRequest className="w-4 h-4 text-[var(--brand)]" />
                  <span>Pull Request Milestone Evidence</span>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                  Merged pull requests provide non-repudiable evidence for milestone completion.
                  The webhook parser verifies HMAC-SHA256 signatures before updating deliverable statuses.
                </p>
              </Card>

              <Card variant="default" padding="md" className="space-y-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--text-primary)]">
                  <ShieldAlert className="w-4 h-4 text-emerald-500" />
                  <span>Least-Privilege Security</span>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                  Read-only repository permissions. Webhook authentication uses high-entropy HMAC secrets.
                  No sensitive source code or private intellectual property is stored or mirrored in the platform.
                </p>
              </Card>

              <Card variant="default" padding="md" className="space-y-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--text-primary)]">
                  <Info className="w-4 h-4 text-blue-500" />
                  <span>What Code Evidence Proves & Does Not Prove</span>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                  A commit proves software delivery; it does not prove customer adoption or business success.
                  Crab Designer Platform strictly separates observed technical events from venture validation outcomes.
                </p>
              </Card>
            </div>
          </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
