import { notFound } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import {
  SubmissionStatusBadge,
  Button,
  Card,
} from "@/components/ui/primitives";
import { CreatorActions } from "./creator-actions";
import { ConfidentialWatermark } from "@/components/ui/confidential-watermark";
import {
  getSubmissionById,
  getSubmissionReviews,
} from "@/lib/server/submissions";
import { getShellContext } from "@/lib/server/shell-context";
import { relativeTime, fullDate } from "@/lib/utils";
import {
  ArrowLeft,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react";

interface SubmissionDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SubmissionDetailPage({ params }: SubmissionDetailPageProps) {
  const { id } = await params;
  const { currentUser, ventures } = await getShellContext();

  let submission;
  let reviews = [];
  try {
    submission = await getSubmissionById(id);
    reviews = await getSubmissionReviews(id);
  } catch {
    notFound();
  }

  const isSubmitter = submission.submitterId === currentUser.id;
  const isReviewerOrAdmin =
    ["founder", "admin"].includes(currentUser.role) ||
    submission.reviewerId === currentUser.id;

  return (
    <AppShell
      currentUser={currentUser}
      ventures={ventures}
    >
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg-base)]">
        <Header
          title={submission.title}
          subtitle={`Opportunity submitted ${relativeTime(submission.createdAt)}`}
          actions={
            <div className="flex items-center gap-2">
              <Link href="/submissions">
                <Button variant="ghost" size="sm" icon={<ArrowLeft className="w-3.5 h-3.5" />}>
                  Back to Submissions
                </Button>
              </Link>
              {isReviewerOrAdmin && (
                <Link href={`/review/${submission.id}`}>
                  <Button variant="primary" size="sm" icon={<Sparkles className="w-3.5 h-3.5" />}>
                    Open Review Workspace
                  </Button>
                </Link>
              )}
            </div>
          }
        />

        <div className="w-full flex-1 overflow-y-auto relative">
          <ConfidentialWatermark
            currentUser={currentUser}
            resourceType="Creator Submission & Pitch Proposal"
          />
          <div className="w-full max-w-4xl mx-auto p-6 space-y-6 relative z-10">
          {/* Status and Origin Banner */}
          <Card variant="default" padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <SubmissionStatusBadge status={submission.status} />
              <span className="text-[11px] font-medium uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--bg-surface-nested)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]">
                {submission.origin === "external" ? "Creator Pitch" : "Internal Opportunity"}
              </span>
              {submission.convertedEntityType && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[var(--success-subtle)] text-[var(--success)] border border-[var(--border-success)] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Converted to {submission.convertedEntityType}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-[12px] text-[var(--text-tertiary)]">
              <Clock className="w-3.5 h-3.5" />
              <span>Created: {fullDate(submission.createdAt)}</span>
            </div>
          </Card>

          {/* Decision Rationale Banner if Terminal */}
          {submission.decisionRationale && (
            <Card
              variant="elevated"
              padding="md"
              className={`space-y-1.5 ${
                submission.status === "accepted"
                  ? "bg-[var(--success-subtle)]/30 border-[var(--border-success)]"
                  : submission.status === "rejected"
                  ? "bg-[var(--danger-subtle)]/30 border-[var(--border-danger)]"
                  : "bg-[var(--bg-surface-elevated)] border-[var(--border-subtle)]"
              }`}
            >
              <div className="text-[12px] font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                {submission.status === "accepted" && <CheckCircle2 className="w-4 h-4 text-[var(--success)]" />}
                {submission.status === "rejected" && <AlertCircle className="w-4 h-4 text-[var(--danger)]" />}
                {submission.status === "deferred" && <Clock className="w-4 h-4 text-[var(--text-tertiary)]" />}
                <span>Crab Review Decision Rationale</span>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                {submission.decisionRationale}
              </p>
            </Card>
          )}

          {/* Interactive Creator Action Center (Info Responses & Withdrawal) */}
          <CreatorActions submission={submission} isSubmitter={isSubmitter} />

          {/* Opportunity Brief */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
              {/* Description */}
              <Card variant="default" padding="lg" className="space-y-2">
                <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Overview & Description
                </h3>
                <p className="text-[13px] text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                  {submission.description || "No description provided."}
                </p>
              </Card>

              {/* Problem */}
              {submission.problem && (
                <Card variant="default" padding="lg" className="space-y-2">
                  <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    Problem Solved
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

            {/* Right Column: Requested Support & Submitter Profile */}
            <div className="space-y-6">
              {/* Requested Support Breakdown */}
              <Card variant="default" padding="md" className="space-y-3">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Requested Support
                </h3>
                {submission.requestedSupport && submission.requestedSupport.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    {submission.requestedSupport.map((cat) => (
                      <div
                        key={cat}
                        className="px-2.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[12px] font-medium capitalize text-[var(--text-primary)] flex items-center justify-between"
                      >
                        <span>{cat}</span>
                        <span className="text-[11px] text-[var(--text-tertiary)]">Requested</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12px] text-[var(--text-tertiary)]">None specified.</p>
                )}
              </Card>

              {/* Submitter & Reviewer Meta */}
              <Card variant="default" padding="md" className="space-y-3 text-[12px]">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Participants
                </h3>
                <div className="space-y-2.5">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider font-semibold text-[var(--text-tertiary)]">Submitter</div>
                    <div className="font-medium text-[var(--text-primary)] mt-0.5">
                      {submission.submitter?.name || "Creator"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase tracking-wider font-semibold text-[var(--text-tertiary)]">Assigned Reviewer</div>
                    <div className="font-medium text-[var(--text-secondary)] mt-0.5">
                      {submission.reviewer?.name || "Pending reviewer assignment"}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Creator-Visible Review History Timeline */}
          <Card variant="default" padding="lg" className="space-y-4">
            <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Review & Lifecycle Activity
            </h3>

            {reviews.length === 0 ? (
              <p className="text-[12px] text-[var(--text-tertiary)]">No lifecycle events recorded yet.</p>
            ) : (
              <div className="space-y-4 relative pl-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-[var(--border-subtle)]">
                {reviews.map((rev) => (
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

          {/* Legal IP Guarantee */}
          <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] flex items-center gap-3 text-[11px] text-[var(--text-tertiary)]">
            <ShieldCheck className="w-4 h-4 text-[var(--brand)] shrink-0" />
            <span>
              <strong>Creator Autonomy Guarantee:</strong> This submission record is confidential to you and authorized Crab reviewers. Review deliberations do not transfer intellectual property or legal rights.
            </span>
          </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
