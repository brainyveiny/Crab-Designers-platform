import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { AccessDenied } from "@/components/ui/access-denied";
import { Card, Button } from "@/components/ui/primitives";
import { Plug, GitBranch, FolderGit2 } from "lucide-react";
import { getShellContext } from "@/lib/server/shell-context";
import { getRepositoryMappings } from "@/lib/server/engineering";
import { getGithubConnection, getDiscoveredRepositories } from "@/lib/server/github-connection";
import { GithubPortfolioConnect } from "./github-portfolio-connect";

export const metadata = {
  title: "Integrations Hub — Crab Designer Platform",
};

export default async function IntegrationsPage() {
  const { currentUser, ventures, isCreator } = await getShellContext();

  if (isCreator) {
    return (
      <AppShell currentUser={currentUser} ventures={ventures}>
        <AccessDenied
          title="Integrations Management Restricted"
          message="Integration configuration is restricted to organization administrators."
          actionHref="/"
          actionLabel="Return to Company Pulse"
        />
      </AppShell>
    );
  }

  const connection = await getGithubConnection();
  const { repositories } = await getDiscoveredRepositories();
  const mappings = await getRepositoryMappings();
  const hasWebhookSecret = !!process.env.GITHUB_WEBHOOK_SECRET;
  const isConnected = hasWebhookSecret && mappings.length > 0;

  return (
    <AppShell currentUser={currentUser} ventures={ventures}>
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        <Header
          title="Integrations"
          subtitle="External synchronization services, developer webhooks, and third-party evidence connectors."
        />

        <div className="w-full flex-1 overflow-y-auto">
          <div className="w-full max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
          {/* GitHub Portfolio Connector */}
          <GithubPortfolioConnect
            connection={connection}
            repositories={repositories}
            ventures={ventures}
          />

          <div className="space-y-4 pt-4 border-t border-[var(--border-subtle)]">
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Additional Connectors
            </h3>

            <div className="space-y-3">
              {/* GitHub */}
              <Card variant="default" padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                    <GitBranch className="w-5 h-5 text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
                        GitHub
                      </h4>
                      {isConnected ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                          Active ({mappings.length} {mappings.length === 1 ? "Repo" : "Repos"})
                        </span>
                      ) : mappings.length > 0 ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20">
                          Awaiting Webhook Secret ({mappings.length} Mapped)
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]">
                          Pending Repositories
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                      Stream commits, pull request merges, releases, and CI/CD workflow verification as non-repudiable milestone evidence.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <Link href="/engineering">
                    <Button variant="secondary" size="sm">
                      {mappings.length > 0 ? "Manage Repositories" : "Configure Mapping"}
                    </Button>
                  </Link>
                </div>
              </Card>

              {/* Google Drive */}
              <Card variant="default" padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 opacity-75">
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                    <FolderGit2 className="w-5 h-5 text-[var(--text-tertiary)]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
                        Google Workspace & Drive
                      </h4>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]">
                        Planned
                      </span>
                    </div>
                    <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                      Bi-directional document linking for venture deliverables and creator research dossiers.
                    </p>
                  </div>
                </div>

                <div className="shrink-0 self-end sm:self-center">
                  <span className="text-[11px] text-[var(--text-tertiary)]">Phase 3</span>
                </div>
              </Card>

              {/* Webhooks */}
              <Card variant="default" padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 opacity-75">
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                    <Plug className="w-5 h-5 text-[var(--text-tertiary)]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
                        Custom Inbound Webhooks
                      </h4>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]">
                        Planned
                      </span>
                    </div>
                    <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                      Ingest build, deployment, or customer adoption events from bespoke external microservices.
                    </p>
                  </div>
                </div>

                <div className="shrink-0 self-end sm:self-center">
                  <span className="text-[11px] text-[var(--text-tertiary)]">Phase 3</span>
                </div>
              </Card>
            </div>
          </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
