import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { AccessDenied } from "@/components/ui/access-denied";
import { Compass } from "lucide-react";
import { getShellContext } from "@/lib/server/shell-context";
import { getCompanyObjectives } from "@/lib/server/pulse";
import { getOrganizationMembers } from "@/lib/server/organization";
import { StrategyClient } from "./strategy-client";
import { ConfidentialWatermark } from "@/components/ui/confidential-watermark";
import type { CompanyObjective, User } from "@/types";

export const metadata = {
  title: "Strategic Direction — Crab Designer Platform",
};

export default async function StrategyPage() {
  const { currentUser, ventures, isCreator } = await getShellContext();

  if (isCreator) {
    return (
      <AppShell currentUser={currentUser} ventures={ventures}>
        <AccessDenied
          title="Internal Strategy Restricted"
          message="Company strategy and executive objectives are restricted to internal Crab leadership and team members."
          actionHref="/"
          actionLabel="Return to Company Pulse"
        />
      </AppShell>
    );
  }

  let objectives: CompanyObjective[] = [];
  try {
    objectives = await getCompanyObjectives();
  } catch {
    objectives = [];
  }

  let members: User[] = [];
  try {
    members = await getOrganizationMembers();
  } catch {
    members = [currentUser];
  }

  const canManage = ["founder", "admin"].includes(currentUser.role);

  return (
    <AppShell currentUser={currentUser} ventures={ventures}>
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        <Header
          title="Strategy & Objectives"
          subtitle="Connecting company strategy to active ventures, measurable targets, and verified delivery."
        />

        <div className="w-full flex-1 overflow-y-auto relative">
          <ConfidentialWatermark
            currentUser={currentUser}
            resourceType="Strategic Priorities & Executive Objectives"
          />
          <div className="w-full max-w-7xl mx-auto p-6 lg:p-10 space-y-8 relative z-10">
          {/* Executive Strategy Explainer Card */}
          <div className="p-5 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase font-mono tracking-wider text-[var(--brand)]">
              <Compass className="w-4 h-4" />
              <span>Crab Designer Platform Strategy Framework</span>
            </div>
            <h2 className="text-[16px] font-bold text-[var(--text-primary)] tracking-tight">
              Evidence-Backed Strategic Alignment
            </h2>
            <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed max-w-3xl">
              Unlike generic OKR trackers, Crab Designer Platform connects strategic priorities directly to venture hypotheses,
              project cycles, and verified evidence (such as accepted deliverables and code deployment verification).
              Progress reflects accepted deliverables and source records, never arbitrary percentage sliders.
            </p>
          </div>

          {/* Interactive Strategy Management Workbench */}
          <StrategyClient
            initialObjectives={objectives}
            ventures={ventures}
            members={members}
            canManage={canManage}
          />

          {/* Strategic Hierarchy Diagram */}
          <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-tertiary)] space-y-1">
            <span className="font-semibold text-[var(--text-secondary)]">Traceability Hierarchy:</span>
            <p>
              Company Strategy $\rightarrow$ Objectives $\rightarrow$ Ventures $\rightarrow$ Projects $\rightarrow$ Milestones $\rightarrow$ Source Evidence
            </p>
          </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
