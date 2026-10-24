import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import {
  SubmissionStatusBadge,
  Button,
  Card,
  EmptyState,
} from "@/components/ui/primitives";
import { AccessDenied } from "@/components/ui/access-denied";
import { Sparkles, CheckCircle2, ArrowRight } from "lucide-react";
import { relativeTime } from "@/lib/utils";
import { getSubmissions } from "@/lib/server/submissions";
import { getVentures } from "@/lib/server/ventures";
import { verifySession } from "@/lib/dal";
import { hasPermission } from "@/lib/permissions";
import { PROTOTYPE_CURRENT_USER, PROTOTYPE_PROJECTS } from "@/lib/prototype-data";
import type {
  Submission,
  SubmissionStatus,
  SubmissionOrigin,
  SubmissionSupportCategory,
  Venture,
  User,
} from "@/types";

export const metadata = {
  title: "Venture Review Queue",
};

interface ReviewPageProps {
  searchParams?: Promise<{
    status?: string;
    origin?: string;
    category?: string;
  }>;
}

export default async function ReviewQueuePage({ searchParams }: ReviewPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const activeStatus = resolvedSearchParams.status as SubmissionStatus | undefined;
  const activeOrigin = resolvedSearchParams.origin as SubmissionOrigin | undefined;
  const activeCategory = resolvedSearchParams.category as SubmissionSupportCategory | undefined;

  let currentUser: User = PROTOTYPE_CURRENT_USER;
  let isAuthorized = false;

  try {
    const session = await verifySession();
    currentUser = {
      id: session.profile.id,
      name: session.profile.fullName || "User",
      email: session.profile.email,
      role: session.profile.role,
      status: "active",
      avatarUrl: null,
      timezone: session.profile.timezone || "UTC",
      preferences: {
        theme: "dark",
        reduceTransparency: false,
        reduceMotion: false,
        sidebarCollapsed: false,
        defaultVisibility: "company",
        notificationsEnabled: false,
      },
      createdAt: "",
      updatedAt: "",
    };

    isAuthorized = hasPermission(session, "review_submission");
  } catch {
    // Prototype mode: treat admin as authorized
    isAuthorized = ["founder", "admin", "manager", "member"].includes(currentUser.role);
  }

  let ventures: Venture[] = [];
  try {
    ventures = await getVentures();
  } catch {
    // Continue
  }

  if (!isAuthorized) {
    return (
      <AppShell
        currentUser={currentUser}
        projects={PROTOTYPE_PROJECTS}
        ventures={ventures}
      >
        <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
          <Header title="Review Queue" subtitle="Internal Crab reviewer evaluation workspace." />
          <div className="p-8">
            <AccessDenied
              title="Review Queue Access Restricted"
              message="Only authorized Crab reviewers and workspace administrators can evaluate submissions."
            />
          </div>
        </div>
      </AppShell>
    );
  }

  let submissions: Submission[] = [];
  try {
    submissions = await getSubmissions({
      status: activeStatus,
      origin: activeOrigin,
      category: activeCategory,
      limit: 50,
    });
  } catch {
    submissions = [];
  }

  // Calculate metrics
  const totalSubmissions = submissions.length;
  const underReviewCount = submissions.filter((s) => s.status === "under_review").length;
  const needsInfoCount = submissions.filter((s) => s.status === "needs_information").length;
  const acceptedCount = submissions.filter((s) => s.status === "accepted").length;

  const statusTabs: { label: string; value?: SubmissionStatus }[] = [
    { label: "All" },
    { label: "Under Review", value: "under_review" },
    { label: "Needs Info", value: "needs_information" },
    { label: "Submitted", value: "submitted" },
    { label: "Accepted", value: "accepted" },
    { label: "Deferred", value: "deferred" },
    { label: "Rejected", value: "rejected" },
  ];

  return (
    <AppShell
      currentUser={currentUser}
      projects={PROTOTYPE_PROJECTS}
      ventures={ventures}
    >
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        <Header
          title="Review Queue"
          subtitle="Evaluate, deliberate, and decide on incoming creator submissions and internal opportunities."
          actions={
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono px-2 py-1 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[var(--text-tertiary)]">
                {submissions.length} Total Opportunities
              </span>
            </div>
          }
        />

        {/* Metrics Overview */}
        <div className="px-6 pt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div className="text-[10px] uppercase font-mono tracking-wider text-[var(--text-tertiary)]">
              Total Queue
            </div>
            <div className="text-[18px] font-semibold text-[var(--text-primary)] mt-0.5">
              {totalSubmissions}
            </div>
          </div>
          <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div className="text-[10px] uppercase font-mono tracking-wider text-[var(--text-tertiary)]">
              Under Review
            </div>
            <div className="text-[18px] font-semibold text-[var(--brand)] mt-0.5">
              {underReviewCount}
            </div>
          </div>
          <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div className="text-[10px] uppercase font-mono tracking-wider text-[var(--text-tertiary)]">
              Needs Information
            </div>
            <div className="text-[18px] font-semibold text-[var(--warning)] mt-0.5">
              {needsInfoCount}
            </div>
          </div>
          <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div className="text-[10px] uppercase font-mono tracking-wider text-[var(--text-tertiary)]">
              Accepted Opportunities
            </div>
            <div className="text-[18px] font-semibold text-[var(--success)] mt-0.5">
              {acceptedCount}
            </div>
          </div>
        </div>

        {/* Filter Navigation */}
        <div className="px-6 pt-4 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)]">
          {/* Status tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {statusTabs.map((tab) => {
              const isActive = tab.value === activeStatus || (!tab.value && !activeStatus);
              const href = tab.value ? `/review?status=${tab.value}` : "/review";
              return (
                <Link key={tab.label} href={href}>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-[var(--radius-sm)] text-[12px] font-medium transition-colors ${
                      isActive
                        ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-semibold border border-[var(--border-default)]"
                        : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    {tab.label}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Origin filter */}
          <div className="flex items-center gap-2 text-[12px]">
            <Link
              href="/review"
              className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                !activeOrigin
                  ? "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border border-[var(--border-default)]"
                  : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              }`}
            >
              All Origins
            </Link>
            <Link
              href="/review?origin=external"
              className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                activeOrigin === "external"
                  ? "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border border-[var(--border-default)]"
                  : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Creator Pitches
            </Link>
            <Link
              href="/review?origin=internal"
              className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                activeOrigin === "internal"
                  ? "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border border-[var(--border-default)]"
                  : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Internal Crab
            </Link>
          </div>
        </div>

        {/* Submissions Queue Table/Card List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2.5">
          {submissions.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="w-8 h-8 text-[var(--text-tertiary)]" />}
              title="Review queue empty"
              description="No submissions match the selected filters."
            />
          ) : (
            submissions.map((sub) => (
              <Link key={sub.id} href={`/review/${sub.id}`} className="block group">
                <Card
                  variant="default"
                  padding="md"
                  className="transition-all hover:border-[var(--brand)] hover:bg-[var(--bg-hover)]"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <SubmissionStatusBadge status={sub.status} />
                        <span className="text-[11px] font-medium uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]">
                          {sub.origin === "external" ? "Creator Pitch" : "Internal Proposal"}
                        </span>
                        {sub.convertedEntityType && (
                          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[var(--success-subtle)] text-[var(--success)] border border-[var(--border-success)] flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Converted ({sub.convertedEntityType})
                          </span>
                        )}
                      </div>

                      <h3 className="text-[14px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--brand)] transition-colors truncate">
                        {sub.title}
                      </h3>

                      <div className="flex items-center gap-3 text-[11px] text-[var(--text-tertiary)] pt-1 flex-wrap">
                        <span>
                          Submitter:{" "}
                          <strong className="text-[var(--text-secondary)]">
                            {sub.submitter?.name || "Creator"}
                          </strong>
                        </span>
                        <span>•</span>
                        <span>
                          Reviewer:{" "}
                          <strong className="text-[var(--text-secondary)]">
                            {sub.reviewer?.name || "Unassigned"}
                          </strong>
                        </span>
                        <span>•</span>
                        <span>Submitted {relativeTime(sub.createdAt)}</span>
                      </div>

                      {/* Requested support category tags */}
                      {sub.requestedSupport && sub.requestedSupport.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-1.5">
                          {sub.requestedSupport.map((cat) => (
                            <span
                              key={cat}
                              className="text-[10px] px-1.5 py-0.2 rounded bg-[var(--bg-surface-nested)] text-[var(--text-secondary)] border border-[var(--border-subtle)] capitalize font-mono"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0 sm:self-center">
                      <Button variant="secondary" size="xs" icon={<ArrowRight className="w-3.5 h-3.5" />}>
                        Review
                      </Button>
                    </div>
                  </div>
                </Card>
              </Link>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
