import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import {
  SubmissionStatusBadge,
  Button,
  Card,
  EmptyState,
} from "@/components/ui/primitives";
import { Sparkles, Plus, AlertCircle, ArrowRight, ShieldCheck, Clock, CheckCircle2 } from "lucide-react";
import { relativeTime } from "@/lib/utils";
import { getSubmissions } from "@/lib/server/submissions";
import { getShellContext } from "@/lib/server/shell-context";
import type { Submission, SubmissionStatus } from "@/types";

export const metadata = {
  title: "Opportunities & Submissions",
};

interface SubmissionsPageProps {
  searchParams?: Promise<{ status?: string }>;
}

export default async function SubmissionsPage({ searchParams }: SubmissionsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const activeStatus =
    typeof resolvedSearchParams.status === "string" ? (resolvedSearchParams.status as SubmissionStatus) : undefined;

  const { currentUser, ventures } = await getShellContext();

  let submissions: Submission[] = [];
  try {
    submissions = await getSubmissions(
      activeStatus ? { status: activeStatus } : undefined
    );
  } catch {
    submissions = [];
  }

  const isCreator = currentUser.role === "creator";
  const needsInfoCount = submissions.filter((s) => s.status === "needs_information").length;

  const statusFilters: { label: string; value?: SubmissionStatus }[] = [
    { label: "All" },
    { label: "Under Review", value: "under_review" },
    { label: "Needs Info", value: "needs_information" },
    { label: "Accepted", value: "accepted" },
    { label: "Submitted", value: "submitted" },
    { label: "Deferred", value: "deferred" },
    { label: "Rejected", value: "rejected" },
    { label: "Withdrawn", value: "withdrawn" },
  ];

  return (
    <AppShell
      currentUser={currentUser}
      ventures={ventures}
    >
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        <Header
          title={isCreator ? "My Submissions" : "Opportunities & Intake"}
          subtitle={
            isCreator
              ? "Track your submitted projects and review feedback. You retain full ownership of your work."
              : "Crab venture studio intake queue: internal team proposals and external creator submissions."
          }
          actions={
            <Link href="/submissions/new">
              <Button variant="brand" size="md" icon={<Plus className="w-4 h-4" />}>
                Submit Opportunity
              </Button>
            </Link>
          }
        />

        {/* Action required notification for creators */}
        {needsInfoCount > 0 && isCreator && (
          <div className="mx-6 mt-4 p-3.5 rounded-[var(--radius-md)] bg-[var(--warning-subtle)] border border-[var(--border-warning)] flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-[var(--warning)] shrink-0 mt-0.5" />
            <div className="flex-1 text-[12px] text-[var(--text-primary)]">
              <p className="font-semibold text-[var(--warning)]">
                Action Required on {needsInfoCount} Submission{needsInfoCount > 1 ? "s" : ""}
              </p>
              <p className="text-[var(--text-secondary)] mt-0.5">
                Crab reviewers have requested additional details or clarification. Click on the flagged submission below to provide the requested information.
              </p>
            </div>
          </div>
        )}

        {/* IP Protection Notice */}
        <div className="mx-6 mt-3 px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-tertiary)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--brand)] shrink-0" />
            <span>
              <strong>Creator Ownership Guarantee:</strong> Submitting an idea or business proposal never transfers intellectual property, equity, or proprietary rights to Crab.
            </span>
          </div>
          <span className="hidden md:inline text-[11px] font-medium text-[var(--text-tertiary)]">
            Stage 2B Verified
          </span>
        </div>

        {/* Status Filter Tabs */}
        <div className="px-6 pt-4 pb-2 flex items-center gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] scrollbar-none">
          {statusFilters.map((tab) => {
            const isActive = tab.value === activeStatus || (!tab.value && !activeStatus);
            const href = tab.value ? `/submissions?status=${tab.value}` : "/submissions";
            return (
              <Link key={tab.label} href={href} className="shrink-0">
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-[var(--radius-sm)] text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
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

        {/* Submissions List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {submissions.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="w-8 h-8 text-[var(--text-tertiary)]" />}
              title="No submissions found"
              description={
                activeStatus
                  ? `There are no submissions currently in '${activeStatus}' status.`
                  : "You have not submitted any opportunities yet. Submit your project or idea to collaborate with Crab."
              }
              action={
                <Link href="/submissions/new">
                  <Button variant="brand" size="md" icon={<Plus className="w-4 h-4" />}>
                    Submit Opportunity
                  </Button>
                </Link>
              }
            />
          ) : (
            submissions.map((sub) => (
              <Link key={sub.id} href={`/submissions/${sub.id}`} className="block group">
                <Card
                  variant="default"
                  padding="md"
                  className="transition-all hover:border-[var(--border-default)] hover:bg-[var(--bg-hover)]"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <SubmissionStatusBadge status={sub.status} />
                        <span className="text-[11px] font-medium uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]">
                          {sub.origin === "external" ? "Creator Pitch" : "Internal Opportunity"}
                        </span>
                        {sub.convertedEntityType && (
                          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[var(--success-subtle)] text-[var(--success)] border border-[var(--border-success)] flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Converted to {sub.convertedEntityType}
                          </span>
                        )}
                      </div>

                      <h3 className="text-[14px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--brand)] transition-colors truncate">
                        {sub.title}
                      </h3>

                      {sub.description && (
                        <p className="text-[12px] text-[var(--text-secondary)] line-clamp-2 mt-1">
                          {sub.description}
                        </p>
                      )}

                      {/* Requested support categories */}
                      {sub.requestedSupport && sub.requestedSupport.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap mt-2.5">
                          <span className="text-[10px] uppercase font-semibold text-[var(--text-tertiary)] mr-1">
                            Support:
                          </span>
                          {sub.requestedSupport.map((cat) => (
                            <span
                              key={cat}
                              className="text-[11px] px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface-nested)] text-[var(--text-secondary)] border border-[var(--border-subtle)] font-mono"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Metadata & Right Action */}
                    <div className="flex items-center gap-4 shrink-0 sm:self-center">
                      <div className="text-right text-[11px] text-[var(--text-tertiary)]">
                        <div className="flex items-center gap-1 justify-end">
                          <Clock className="w-3 h-3" />
                          <span>Submitted {relativeTime(sub.createdAt)}</span>
                        </div>
                        {sub.reviewer && (
                          <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                            Reviewer: {sub.reviewer.name}
                          </div>
                        )}
                      </div>

                      <ArrowRight className="w-4 h-4 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </div>

                  {/* Highlight banner if needs information */}
                  {sub.status === "needs_information" && (
                    <div className="mt-3 pt-3 border-t border-[var(--border-warning)]/40 flex items-center justify-between text-[12px] text-[var(--warning)]">
                      <span className="flex items-center gap-1.5 font-medium">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Reviewer requested more information. Click to submit your response.
                      </span>
                      <span className="font-semibold underline">Respond &rarr;</span>
                    </div>
                  )}
                </Card>
              </Link>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
