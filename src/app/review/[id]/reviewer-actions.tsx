"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui/primitives";
import {
  updateSubmissionStatusAction,
  addInternalReviewNoteAction,
  convertSubmissionAction,
  assignSubmissionReviewerAction,
} from "@/app/submissions/actions";
import type { Submission, SubmissionReview, Venture } from "@/types";
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  HelpCircle,
  MessageSquare,
  Lock,
  FolderPlus,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

interface ReviewerActionsProps {
  submission: Submission;
  reviews: SubmissionReview[];
  currentUserId: string;
  currentUserRole?: import("@/types").UserRole;
  ventures: Venture[];
}

export function ReviewerActions({
  submission,
  reviews,
  currentUserId,
  currentUserRole,
  ventures,
}: ReviewerActionsProps) {
  const router = useRouter();

  // Status transition state
  const [activeModal, setActiveModal] = useState<
    "request_info" | "accept" | "reject" | "defer" | "convert" | null
  >(null);
  const [rationale, setRationale] = useState("");
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Internal note state
  const [internalNote, setInternalNote] = useState("");
  const [noteLoading, setNoteLoading] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  // Conversion state
  const [convertType, setConvertType] = useState<"project" | "venture">("project");
  const [convertName, setConvertName] = useState(submission.title);
  const [convertPurpose, setConvertPurpose] = useState(submission.description || "");
  const [selectedVentureId, setSelectedVentureId] = useState<string>(
    ventures[0]?.id || ""
  );
  const [convertLoading, setConvertLoading] = useState(false);
  const [convertError, setConvertError] = useState<string | null>(null);

  // Filter internal notes from reviews
  const internalNotes = reviews.filter((r) => r.isInternal);

  const handleStatusChange = async (
    targetStatus: "under_review" | "needs_information" | "accepted" | "rejected" | "deferred"
  ) => {
    setStatusLoading(true);
    setStatusError(null);

    try {
      const res = await updateSubmissionStatusAction(submission.id, {
        status: targetStatus,
        rationale: rationale.trim() || undefined,
      });

      if (!res.success) {
        setStatusError(res.error || "Failed to update status.");
        setStatusLoading(false);
        return;
      }

      setActiveModal(null);
      setRationale("");
      router.refresh();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "Error updating status.");
    } finally {
      setStatusLoading(false);
    }
  };

  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!internalNote.trim()) return;

    setNoteLoading(true);
    setNoteError(null);

    try {
      const res = await addInternalReviewNoteAction(submission.id, internalNote.trim());
      if (!res.success) {
        setNoteError(res.error || "Failed to add internal note.");
        setNoteLoading(false);
        return;
      }

      setInternalNote("");
      router.refresh();
    } catch (err) {
      setNoteError(err instanceof Error ? err.message : "Error adding internal note.");
    } finally {
      setNoteLoading(false);
    }
  };

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    setConvertLoading(true);
    setConvertError(null);

    try {
      const res = await convertSubmissionAction(submission.id, {
        targetType: convertType,
        name: convertName.trim() || submission.title,
        purpose: convertPurpose.trim() || undefined,
        ventureId: convertType === "project" && selectedVentureId ? selectedVentureId : undefined,
      });

      if (!res.success) {
        setConvertError(res.error || "Failed to convert submission.");
        setConvertLoading(false);
        return;
      }

      setActiveModal(null);
      router.refresh();
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : "Error converting submission.");
    } finally {
      setConvertLoading(false);
    }
  };

  const handleClaimReview = async () => {
    setStatusLoading(true);
    try {
      await assignSubmissionReviewerAction(submission.id, currentUserId);
      if (submission.status === "submitted") {
        await updateSubmissionStatusAction(submission.id, {
          status: "under_review",
          rationale: "Review initiated by assigned reviewer.",
        });
      }
      router.refresh();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "Failed to assign reviewer.");
    } finally {
      setStatusLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Reviewer Action Bar */}
      <Card variant="elevated" padding="md" className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
              Reviewer Decision & Actions
            </h4>
            <p className="text-[11px] text-[var(--text-tertiary)]">
              Current state: <strong className="text-[var(--text-secondary)]">{submission.status}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* If unassigned or in submitted status */}
            {!submission.reviewerId && (
              <Button
                variant="primary"
                size="xs"
                onClick={handleClaimReview}
                loading={statusLoading}
                icon={<UserCheck className="w-3.5 h-3.5" />}
              >
                Claim & Start Review
              </Button>
            )}

            {submission.status === "submitted" && submission.reviewerId && (
              <Button
                variant="primary"
                size="xs"
                onClick={() => handleStatusChange("under_review")}
                loading={statusLoading}
                icon={<Sparkles className="w-3.5 h-3.5" />}
              >
                Start Review
              </Button>
            )}

            {["submitted", "under_review", "deferred"].includes(submission.status) && (
              <>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    setRationale("");
                    setActiveModal("request_info");
                  }}
                  icon={<HelpCircle className="w-3.5 h-3.5" />}
                >
                  Request Info
                </Button>

                <Button
                  variant="brand"
                  size="xs"
                  onClick={() => {
                    setRationale("");
                    setActiveModal("accept");
                  }}
                  icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                >
                  Accept
                </Button>

                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    setRationale("");
                    setActiveModal("defer");
                  }}
                  icon={<Clock className="w-3.5 h-3.5" />}
                >
                  Defer
                </Button>

                <Button
                  variant="danger"
                  size="xs"
                  onClick={() => {
                    setRationale("");
                    setActiveModal("reject");
                  }}
                  icon={<XCircle className="w-3.5 h-3.5" />}
                >
                  Reject
                </Button>
              </>
            )}

            {/* If accepted and not yet converted */}
            {submission.status === "accepted" && !submission.convertedEntityType && (
              currentUserRole && ["founder", "admin", "manager"].includes(currentUserRole) ? (
                <Button
                  variant="brand"
                  size="xs"
                  onClick={() => {
                    if (currentUserRole === "manager") {
                      setConvertType("project");
                    }
                    setActiveModal("convert");
                  }}
                  icon={<FolderPlus className="w-3.5 h-3.5" />}
                >
                  Convert to {["founder", "admin"].includes(currentUserRole) ? "Project / Venture" : "Project"}
                </Button>
              ) : (
                <span className="text-[11px] text-[var(--text-tertiary)] italic px-2 py-1">
                  Accepted (Awaiting Founder / Admin conversion)
                </span>
              )
            )}
          </div>
        </div>

        {statusError && (
          <div className="p-2.5 rounded bg-[var(--danger-subtle)] border border-[var(--border-danger)] text-[12px] text-[var(--danger)]">
            {statusError}
          </div>
        )}
      </Card>

      {/* Decision / Action Modals */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <Card variant="elevated" padding="lg" className="w-full max-w-lg space-y-4 shadow-xl">
            {activeModal === "request_info" && (
              <>
                <div className="flex items-center gap-2 text-[var(--warning)]">
                  <HelpCircle className="w-5 h-5" />
                  <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
                    Request Information from Submitter
                  </h4>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  This question will be sent directly to the creator. The opportunity will transition to <strong>Needs Information</strong> until they respond.
                </p>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[var(--text-primary)]">
                    Question / Inquiries <span className="text-[var(--danger)]">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={rationale}
                    onChange={(e) => setRationale(e.target.value)}
                    placeholder="e.g., What are your current monthly active users? Can you clarify your tech stack requirements?"
                    className="w-full px-3 py-2 text-[13px] rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <Button variant="secondary" size="sm" onClick={() => setActiveModal(null)} disabled={statusLoading}>
                    Cancel
                  </Button>
                  <Button
                    variant="brand"
                    size="sm"
                    onClick={() => handleStatusChange("needs_information")}
                    loading={statusLoading}
                  >
                    Send Request to Creator
                  </Button>
                </div>
              </>
            )}

            {activeModal === "accept" && (
              <>
                <div className="flex items-center gap-2 text-[var(--success)]">
                  <CheckCircle2 className="w-5 h-5" />
                  <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
                    Accept Opportunity into Crab
                  </h4>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Accepting this submission registers it as an approved initiative for Crab support. You can optionally convert it into an operational project or venture immediately or at a later time.
                </p>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[var(--text-primary)]">
                    Acceptance Rationale / Partnership Notes
                  </label>
                  <textarea
                    rows={3}
                    value={rationale}
                    onChange={(e) => setRationale(e.target.value)}
                    placeholder="Why Crab decided to accept this project and agreed scope of collaboration..."
                    className="w-full px-3 py-2 text-[13px] rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <Button variant="secondary" size="sm" onClick={() => setActiveModal(null)} disabled={statusLoading}>
                    Cancel
                  </Button>
                  <Button
                    variant="brand"
                    size="sm"
                    onClick={() => handleStatusChange("accepted")}
                    loading={statusLoading}
                  >
                    Confirm Acceptance
                  </Button>
                </div>
              </>
            )}

            {activeModal === "reject" && (
              <>
                <div className="flex items-center gap-2 text-[var(--danger)]">
                  <XCircle className="w-5 h-5" />
                  <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
                    Reject Opportunity
                  </h4>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Please provide a clear, constructive explanation. This rationale will be preserved in the decision history.
                </p>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[var(--text-primary)]">
                    Rejection Rationale <span className="text-[var(--danger)]">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={rationale}
                    onChange={(e) => setRationale(e.target.value)}
                    placeholder="e.g., Outside current Crab focus sectors, market saturation..."
                    className="w-full px-3 py-2 text-[13px] rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <Button variant="secondary" size="sm" onClick={() => setActiveModal(null)} disabled={statusLoading}>
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleStatusChange("rejected")}
                    loading={statusLoading}
                  >
                    Confirm Rejection
                  </Button>
                </div>
              </>
            )}

            {activeModal === "defer" && (
              <>
                <div className="flex items-center gap-2 text-[var(--text-tertiary)]">
                  <Clock className="w-5 h-5" />
                  <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
                    Defer Opportunity Evaluation
                  </h4>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Postpones the review decision until future milestones or market validation occur.
                </p>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[var(--text-primary)]">
                    Deferral Reason <span className="text-[var(--danger)]">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={rationale}
                    onChange={(e) => setRationale(e.target.value)}
                    placeholder="e.g., Re-evaluate in Q3 once creator achieves beta launch..."
                    className="w-full px-3 py-2 text-[13px] rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <Button variant="secondary" size="sm" onClick={() => setActiveModal(null)} disabled={statusLoading}>
                    Cancel
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleStatusChange("deferred")}
                    loading={statusLoading}
                  >
                    Confirm Deferral
                  </Button>
                </div>
              </>
            )}

            {activeModal === "convert" && (
              <form onSubmit={handleConvert} className="space-y-4">
                <div className="flex items-center gap-2 text-[var(--brand)]">
                  <FolderPlus className="w-5 h-5" />
                  <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
                    Convert Accepted Opportunity
                  </h4>
                </div>

                <div className="p-3 rounded bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-secondary)] space-y-1">
                  <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[var(--brand)]" />
                    Operational Conversion Only — No IP Transfer
                  </div>
                  <p>
                    Converting an accepted opportunity initializes a workspace entity inside Crab Designer Platform for task tracking, resource allocation, and milestone management. It <strong>never</strong> transfers creator IP, equity, or ownership.
                  </p>
                </div>

                {convertError && (
                  <div className="p-2.5 rounded bg-[var(--danger-subtle)] border border-[var(--border-danger)] text-[12px] text-[var(--danger)]">
                    {convertError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-[var(--text-primary)]">
                    Target Entity Type
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label
                      onClick={() => setConvertType("project")}
                      className={`p-2.5 rounded border text-center cursor-pointer text-[12px] font-medium transition-all ${
                        convertType === "project"
                          ? "bg-[var(--brand-subtle)] border-[var(--border-brand)] text-[var(--text-primary)]"
                          : "bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-secondary)]"
                      }`}
                    >
                      New Project
                    </label>
                    <label
                      onClick={() => {
                        if (["founder", "admin"].includes(currentUserRole || "")) {
                          setConvertType("venture");
                        }
                      }}
                      className={`p-2.5 rounded border text-center text-[12px] font-medium transition-all ${
                        !["founder", "admin"].includes(currentUserRole || "")
                          ? "opacity-40 cursor-not-allowed bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-tertiary)]"
                          : convertType === "venture"
                          ? "bg-[var(--brand-subtle)] border-[var(--border-brand)] text-[var(--text-primary)] cursor-pointer"
                          : "bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
                      }`}
                      title={!["founder", "admin"].includes(currentUserRole || "") ? "Only Founders and Admins can create new ventures." : undefined}
                    >
                      New Venture {!["founder", "admin"].includes(currentUserRole || "") && "(Founder/Admin only)"}
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-[var(--text-primary)]">
                    Entity Name
                  </label>
                  <input
                    type="text"
                    required
                    value={convertName}
                    onChange={(e) => setConvertName(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-[12px] rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-[var(--text-primary)]">
                    Purpose / Charter
                  </label>
                  <textarea
                    rows={2}
                    value={convertPurpose}
                    onChange={(e) => setConvertPurpose(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-[12px] rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>

                {convertType === "project" && ventures.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-[var(--text-primary)]">
                      Associate with Venture (Optional)
                    </label>
                    <select
                      value={selectedVentureId}
                      onChange={(e) => setSelectedVentureId(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-[12px] rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none"
                    >
                      <option value="">None (Standalone Project)</option>
                      {ventures.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <Button variant="secondary" size="sm" onClick={() => setActiveModal(null)} disabled={convertLoading}>
                    Cancel
                  </Button>
                  <Button variant="brand" size="sm" type="submit" loading={convertLoading}>
                    Confirm Conversion
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      )}

      {/* Internal Deliberation Notes (Strictly Confidential to Crab) */}
      <Card variant="default" padding="lg" className="border-[var(--border-brand)]/30 space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[var(--brand)]" />
            <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
              Internal Deliberation Notes
            </h4>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--brand-subtle)] text-[var(--brand)] border border-[var(--border-brand)]">
            Crab Confidential
          </span>
        </div>

        <p className="text-[11px] text-[var(--text-tertiary)]">
          These internal evaluation notes are strictly isolated and never visible to external creators or non-reviewers.
        </p>

        {noteError && (
          <div className="p-2.5 rounded bg-[var(--danger-subtle)] border border-[var(--border-danger)] text-[12px] text-[var(--danger)]">
            {noteError}
          </div>
        )}

        {/* Existing internal notes thread */}
        <div className="space-y-2.5">
          {internalNotes.length === 0 ? (
            <p className="text-[12px] text-[var(--text-tertiary)] italic">
              No internal review notes recorded yet.
            </p>
          ) : (
            internalNotes.map((note) => (
              <div
                key={note.id}
                className="p-3 rounded-[var(--radius-sm)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)] space-y-1"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {note.actor?.name || "Reviewer"}
                  </span>
                  <span className="text-[10px] text-[var(--text-tertiary)]">
                    {note.createdAt ? new Date(note.createdAt).toLocaleString() : ""}
                  </span>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                  {note.rationale}
                </p>
              </div>
            ))
          )}
        </div>

        {/* Add internal note form */}
        <form onSubmit={handleAddInternalNote} className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
          <textarea
            rows={2}
            value={internalNote}
            onChange={(e) => setInternalNote(e.target.value)}
            placeholder="Add a confidential evaluation note (e.g. market timing, technical feasibility, founder assessment)..."
            className="w-full px-3 py-2 text-[12px] rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none"
          />
          <div className="flex justify-end">
            <Button
              variant="secondary"
              size="xs"
              type="submit"
              loading={noteLoading}
              disabled={!internalNote.trim()}
              icon={<MessageSquare className="w-3 h-3" />}
            >
              Add Internal Note
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
