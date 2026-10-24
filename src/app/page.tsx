import { AppShell } from "@/components/shell/app-shell";
import { CompanyPulse } from "@/components/dashboard/company-pulse";
import { getCompanyPulseData } from "@/lib/server/pulse";
import { getShellContext } from "@/lib/server/shell-context";
import type { CompanyPulseData } from "@/types";

export const metadata = {
  title: "Company Pulse — Crab Designer Platform",
  description: "Executive-level venture intelligence, company strategic priorities, and verified execution tracking.",
};

export default async function HomePage() {
  const { currentUser } = await getShellContext();

  let pulseData: CompanyPulseData;
  try {
    pulseData = await getCompanyPulseData();
  } catch {
    // Graceful fallback for unmigrated local dev environment
    pulseData = {
      organizationName: "Crab Inc. (Synthetic Test Environment)",
      timeContext: {
        formattedDate: new Date().toLocaleDateString("en-US", {
          weekday: "long",
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        timezone: currentUser.timezone || "America/Los_Angeles",
        evaluatedAt: new Date().toISOString(),
      },
      strategicPriorities: [
        {
          id: "sp-1",
          companyId: "c0000000-0000-0000-0000-000000000001",
          title: "Accelerate Venture Inception & Discovery",
          description: "Streamline opportunity reviews and conversion of high-signal creator submissions into operating ventures.",
          timeHorizon: "Q4 2026",
          status: "active",
          priority: "critical",
          targetMetric: "4 Live Prototypes",
          currentMetricValue: "2 Live",
          ownerId: "a0000000-0000-0000-0000-000000000001",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "sp-2",
          companyId: "c0000000-0000-0000-0000-000000000001",
          title: "Append-Only Event Ledger & Causal Traceability",
          description: "Deliver ACID-compliant audit integrity and causal workflow linking across all operations.",
          timeHorizon: "Q4 2026",
          status: "active",
          priority: "high",
          targetMetric: "100% Atomic Coverage",
          currentMetricValue: "16 / 16 Mutations Verified",
          ownerId: "a0000000-0000-0000-0000-000000000002",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      ventures: [
        {
          id: "v0000000-0000-0000-0000-000000000001",
          companyId: "c0000000-0000-0000-0000-000000000001",
          name: "Odyssey Learning",
          slug: "odyssey-learning",
          description: "Adaptive education and interactive curriculum tools for primary STEM.",
          status: "building",
          origin: "internal",
          sourceSubmissionId: null,
          objectiveId: null,
          leadId: "a0000000-0000-0000-0000-000000000001",
          projectCount: 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "v0000000-0000-0000-0000-000000000002",
          companyId: "c0000000-0000-0000-0000-000000000001",
          name: "Pulse Developer Platform",
          slug: "pulse-dev",
          description: "Append-only immutable event ledger and workflow graph infrastructure.",
          status: "scaling",
          origin: "internal",
          sourceSubmissionId: null,
          objectiveId: null,
          leadId: "a0000000-0000-0000-0000-000000000002",
          projectCount: 2,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      activeProjects: [
        {
          id: "b0000000-0000-0000-0000-000000000001",
          name: "LearnPath",
          purpose: "Adaptive learning system for primary and secondary STEM education.",
          divisionId: "d0000000-0000-0000-0000-000000000001",
          ventureId: "v0000000-0000-0000-0000-000000000001",
          ownerId: "a0000000-0000-0000-0000-000000000001",
          status: "active",
          currentCycleId: null,
          visibility: "company",
          color: "amber",
          icon: "BookOpen",
          enabledSections: ["overview", "work", "updates", "notes", "research", "decisions", "metrics", "history"],
          githubRepoId: null,
          githubOwner: null,
          githubRepoName: null,
          githubRepoUrl: null,
          githubDefaultBranch: "main",
          githubVisibility: "public",
          githubPushedAt: null,
          githubSyncedAt: null,
          githubSyncStatus: "pending",
          githubSyncError: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "b0000000-0000-0000-0000-000000000002",
          name: "FinPulse",
          purpose: "Real-time liquidity and automated treasury analytics for growth ventures.",
          divisionId: "d0000000-0000-0000-0000-000000000002",
          ventureId: "v0000000-0000-0000-0000-000000000002",
          ownerId: "a0000000-0000-0000-0000-000000000002",
          status: "active",
          currentCycleId: null,
          visibility: "company",
          color: "blue",
          icon: "BarChart3",
          enabledSections: ["overview", "work", "updates", "notes", "research", "decisions", "metrics", "history"],
          githubRepoId: null,
          githubOwner: null,
          githubRepoName: null,
          githubRepoUrl: null,
          githubDefaultBranch: "main",
          githubVisibility: "public",
          githubPushedAt: null,
          githubSyncedAt: null,
          githubSyncStatus: "pending",
          githubSyncError: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "b0000000-0000-0000-0000-000000000003",
          name: "HealthBridge",
          purpose: "Integrated clinical data interoperability and patient intake gateway.",
          divisionId: "d0000000-0000-0000-0000-000000000003",
          ventureId: null,
          ownerId: "a0000000-0000-0000-0000-000000000001",
          status: "active",
          currentCycleId: null,
          visibility: "project",
          color: "emerald",
          icon: "HeartPulse",
          enabledSections: ["overview", "work", "updates", "notes", "research", "decisions", "metrics", "history"],
          githubRepoId: null,
          githubOwner: null,
          githubRepoName: null,
          githubRepoUrl: null,
          githubDefaultBranch: "main",
          githubVisibility: "public",
          githubPushedAt: null,
          githubSyncedAt: null,
          githubSyncStatus: "pending",
          githubSyncError: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      projectHealthMap: {
        "b0000000-0000-0000-0000-000000000001": {
          projectId: "b0000000-0000-0000-0000-000000000001",
          overallStatus: "on-track",
          blockedItems: 0,
          overdueItems: 0,
          activeItems: 3,
          completedThisCycle: 8,
          lastActivityAt: new Date().toISOString(),
          evidence: ["Deliverables active"],
        },
        "b0000000-0000-0000-0000-000000000002": {
          projectId: "b0000000-0000-0000-0000-000000000002",
          overallStatus: "on-track",
          blockedItems: 0,
          overdueItems: 0,
          activeItems: 5,
          completedThisCycle: 12,
          lastActivityAt: new Date().toISOString(),
          evidence: ["Production pipeline active"],
        },
      },
      attentionRequired: {
        overdueMilestones: [],
        blockers: [],
        pendingDecisions: [],
        integrationFailures: [],
      },
      recentActivity: [],
      dataFreshness: {
        internalDbStatus: "degraded",
        lastDbSync: new Date().toISOString(),
        engineeringSync: {
          provider: "github",
          status: "pending_setup",
          lastSyncAt: null,
          message: "Synthetic fallback mode: Database connection unverified. Configure Supabase and GitHub credentials to stream live evidence.",
          documentationUrl: "/engineering",
        },
      },
      metrics: [],
    };
  }

  return (
    <AppShell
      currentUser={currentUser}
      projects={pulseData.activeProjects}
      ventures={pulseData.ventures}
    >
      <CompanyPulse currentUser={currentUser} pulseData={pulseData} />
    </AppShell>
  );
}
