import { notFound } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import {
  SubmissionStatusBadge,
  Button,
  Card,
} from "@/components/ui/primitives";
import { AccessDenied } from "@/components/ui/access-denied";
import { ReviewerActions } from "./reviewer-actions";
import { ConfidentialWatermark } from "@/components/ui/confidential-watermark";
import {
  getSubmissionById,
  getSubmissionReviews,
} from "@/lib/server/submissions";
import { getVentures } from "@/lib/server/ventures";
import { verifySession } from "@/lib/dal";
import { hasPermission } from "@/lib/permissions";
import { relativeTime, fullDate } from "@/lib/utils";
import { PROTOTYPE_CURRENT_USER, PROTOTYPE_PROJECTS } from "@/lib/prototype-data";
import type { Venture, User } from "@/types";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

interface ReviewDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ReviewDetailPage({ params }: ReviewDetailPageProps) {
  const { id } = await params;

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
          <Header title="Opportunity Review" subtitle="Internal review workspace." />
          <div className="p-8">
            <AccessDenied
              title="Review Access Restricted"
              message="You must be an authorized reviewer or administrator to review submissions."
            />
          </div>
        </div>
      </AppShell>
    );
  }

  let submission;
  let reviews = [];
  try {
    submission = await getSubmissionById(id);
    reviews = await getSubmissionReviews(id);
  } catch {
    notFound();
  }

  // Filter public (creator-visible) reviews for lifecycle stream
  const publicReviews = reviews.filter((r) => !r.isInternal);

  return (
    <AppShell
      currentUser={currentUser}
      projects={PROTOTYPE_PROJECTS}
      ventures={ventures}
    >
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        <Header
          title={`Review: ${submission.title}`}
          subtitle={`Submitted by ${submission.submitter?.name || "Creator"} (${relativeTime(submission.createdAt)})`}
          actions={
            <div className="flex items-center gap-2">
              <Link href="/review">
                <Button variant="ghost" size="sm" icon={<ArrowLeft className="w-3.5 h-3.5" />}>
                  Back to Review Queue
                </Button>
              </Link>
              <Link href={`/submissions/${submission.id}`} target="_blank">
                <Button variant="secondary" size="sm">
                  View Creator Page
                </Button>
              </Link>
            </div>
          }
        />

        <div className="w-full flex-1 overflow-y-auto relative">
          <ConfidentialWatermark
            currentUser={currentUser}
            resourceType="Internal Review Workspace & Deliberations"
          />
          <div className="w-full max-w-5xl mx-auto p-6 space-y-6 relative z-10">
          {/* Metadata Bar */}
          <Card variant="default" padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <SubmissionStatusBadge status={submission.status} />
              <span className="text-[11px] font-medium uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]">
                {submission.origin === "external" ? "External Creator Pitch" : "Internal Opportunity"}
              </span>
              {submission.convertedEntityType && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[var(--success-subtle)] text-[var(--success)] border border-[var(--border-success)] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Converted to {submission.convertedEntityType}
                </span>
              )}
            </div>

            <div className="flex items-center gap-4 text-[12px] text-[var(--text-tertiary)]">
              <span>Reviewer: <strong className="text-[var(--text-secondary)]">{submission.reviewer?.name || "Unassigned"}</strong></span>
              <span>•</span>
              <span>Submitted: {fullDate(submission.createdAt)}</span>
            </div>
          </Card>

          {/* Interactive Reviewer Actions & Internal Deliberations */}
          <ReviewerActions
            submission={submission}
            reviews={reviews}
            currentUserId={currentUser.id}
            currentUserRole={currentUser.role}
            ventures={ventures}
          />

          {/* Opportunity Dossier */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
              {/* Description */}
              <Card variant="default" padding="lg" className="space-y-2">
                <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Idea / Project Description
                </h3>
                <p className="text-[13px] text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                  {submission.description || "No description provided."}
                </p>
              </Card>

              {/* Problem */}
              {submission.problem && (
                <Card variant="default" padding="lg" className="space-y-2">
                  <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    Problem Being Addressed
                  </h3>
                  <p className="text-[13px] text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                    {submission.problem}
                  </p>
                </Card>
              )}

              {/* Solution */}
              {submission.solution && (
                <Card variant="default" padding="lg" className="space-y-2">
                  <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    Proposed Solution & Architecture
                  </h3>
                  <p className="text-[13px] text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                    {submission.solution}
                  </p>
                </Card>
              )}
            </div>

            {/* Right Column: Support & Submitter Profile */}
            <div className="space-y-6">
              {/* Requested Support Breakdown */}
              <Card variant="default" padding="md" className="space-y-3">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Requested Crab Support
                </h3>
                {submission.requestedSupport && submission.requestedSupport.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    {submission.requestedSupport.map((cat) => (
                      <div
                        key={cat}
                        className="px-2.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[12px] font-medium capitalize text-[var(--text-primary)] flex items-center justify-between"
                      >
                        <span>{cat}</span>
                        <span className="text-[10px] text-[var(--brand)] font-mono">Support Requested</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12px] text-[var(--text-tertiary)]">None specified.</p>
                )}
              </Card>

              {/* Submitter Details */}
              <Card variant="default" padding="md" className="space-y-3 text-[12px]">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Submitter Profile
                </h3>
                <div className="space-y-2">
                  <div>
                    <div className="text-[10px] uppercase font-mono text-[var(--text-tertiary)]">Name</div>
                    <div className="font-medium text-[var(--text-primary)]">
                      {submission.submitter?.name || "Creator"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-mono text-[var(--text-tertiary)]">Email</div>
                    <div className="text-[var(--text-secondary)] font-mono text-[11px]">
                      {submission.submitter?.email || "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-mono text-[var(--text-tertiary)]">Account Role</div>
                    <div className="text-[var(--text-secondary)] capitalize">
                      {submission.submitter?.role || "creator"}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Public / Creator-Visible Lifecycle Log */}
          <Card variant="default" padding="lg" className="space-y-4">
            <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Creator-Visible Review & Decision Stream
            </h3>

            {publicReviews.length === 0 ? (
              <p className="text-[12px] text-[var(--text-tertiary)]">No lifecycle events recorded yet.</p>
            ) : (
              <div className="space-y-4 relative pl-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-[var(--border-subtle)]">
                {publicReviews.map((rev) => (
                  <div key={rev.id} className="relative space-y-1">
                    <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-[var(--brand)] border-2 border-[var(--bg-surface)]" />
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="font-semibold text-[var(--text-primary)] capitalize">
                        {rev.action.replace("_", " ")}
                      </span>
                      <span className="text-[11px] text-[var(--text-tertiary)]">
                        {relativeTime(rev.createdAt)}
                      </span>
                    </div>

                    {rev.rationale && (
                      <p className="text-[12px] text-[var(--text-secondary)] bg-[var(--bg-surface-nested)] p-2.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] mt-1 leading-normal">
                        {rev.rationale}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
