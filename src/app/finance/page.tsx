import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { AccessDenied } from "@/components/ui/access-denied";
import { Card, EmptyState, Button } from "@/components/ui/primitives";
import { Coins, CircleDollarSign, ArrowLeft } from "lucide-react";
import { ConfidentialWatermark } from "@/components/ui/confidential-watermark";
import { getShellContext } from "@/lib/server/shell-context";

export const metadata = {
  title: "Resources & Finance — Crab Designer Platform",
};

export default async function FinancePage() {
  const { currentUser, ventures, isCreator } = await getShellContext();

  if (isCreator) {
    return (
      <AppShell currentUser={currentUser} ventures={ventures}>
        <AccessDenied
          title="Financial Section Restricted"
          message="Financial records and resource commitments are restricted to internal Crab leadership."
          actionHref="/"
          actionLabel="Return to Company Pulse"
        />
      </AppShell>
    );
  }

  return (
    <AppShell currentUser={currentUser} ventures={ventures}>
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        <Header
          title="Resources & Finance"
          subtitle="Venture capital commitments, operational budgets, and resource allocation."
        />

        <div className="w-full flex-1 overflow-y-auto relative">
          <ConfidentialWatermark
            currentUser={currentUser}
            resourceType="Financial Governance & Capital Commitments"
          />
          <div className="w-full max-w-7xl mx-auto p-6 lg:p-10 space-y-8 relative z-10">
          {/* Honest Status Card */}
          <div className="p-5 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase font-mono tracking-wider text-[var(--brand)]">
              <Coins className="w-4 h-4" />
              <span>Module Status: Scheduled for Phase 3 Implementation</span>
            </div>
            <h2 className="text-[16px] font-bold text-[var(--text-primary)] tracking-tight">
              Resources & Financial Governance
            </h2>
            <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed max-w-3xl">
              Crab Designer Platform maintains an evidence-based approach to financial data. We intentionally do not display
              mock revenue tickers, hallucinated valuations, or speculative IRR figures. When live accounting
              and budget integrations are connected in Phase 3, verified budgets, burn rates, and resource commitments will appear here.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card variant="default" padding="md" className="space-y-1.5 opacity-80">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[var(--text-secondary)]">Venture Budgets</span>
                <span className="text-[10px] uppercase font-mono bg-[var(--bg-surface-nested)] px-1.5 py-0.5 rounded text-[var(--text-tertiary)]">Phase 3</span>
              </div>
              <p className="text-[18px] font-bold text-[var(--text-tertiary)]">Unavailable</p>
              <p className="text-[11px] text-[var(--text-tertiary)]">Awaiting ledger integration</p>
            </Card>

            <Card variant="default" padding="md" className="space-y-1.5 opacity-80">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[var(--text-secondary)]">Capital Commitments</span>
                <span className="text-[10px] uppercase font-mono bg-[var(--bg-surface-nested)] px-1.5 py-0.5 rounded text-[var(--text-tertiary)]">Phase 3</span>
              </div>
              <p className="text-[18px] font-bold text-[var(--text-tertiary)]">Unavailable</p>
              <p className="text-[11px] text-[var(--text-tertiary)]">Direct banking sync required</p>
            </Card>

            <Card variant="default" padding="md" className="space-y-1.5 opacity-80">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[var(--text-secondary)]">Shared Studio Costs</span>
                <span className="text-[10px] uppercase font-mono bg-[var(--bg-surface-nested)] px-1.5 py-0.5 rounded text-[var(--text-tertiary)]">Phase 3</span>
              </div>
              <p className="text-[18px] font-bold text-[var(--text-tertiary)]">Unavailable</p>
              <p className="text-[11px] text-[var(--text-tertiary)]">Cross-venture allocation model</p>
            </Card>
          </div>

          <EmptyState
            icon={<CircleDollarSign className="w-8 h-8 text-[var(--text-tertiary)]" />}
            title="Financial Management Under Development"
            description="Financial tracking will be implemented with verified data sources in Phase 3. No live accounting connection is currently enabled."
            action={
              <Link href="/">
                <Button variant="secondary" size="sm" icon={<ArrowLeft className="w-3.5 h-3.5" />}>
                  Back to Company Pulse
                </Button>
              </Link>
            }
          />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
