"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui/primitives";
import {
  respondToInformationRequestAction,
  withdrawSubmissionAction,
} from "@/app/submissions/actions";
import type { Submission } from "@/types";
import {
  AlertCircle,
  Send,
  XCircle,
  AlertTriangle,
} from "lucide-react";

interface CreatorActionsProps {
  submission: Submission;
  isSubmitter: boolean;
}

export function CreatorActions({ submission, isSubmitter }: CreatorActionsProps) {
  const router = useRouter();

  // Information response state
  const [responseMessage, setResponseMessage] = useState("");
  const [updatedProblem, setUpdatedProblem] = useState(submission.problem || "");
  const [updatedSolution, setUpdatedSolution] = useState(submission.solution || "");
  const [isResponding, setIsResponding] = useState(false);
  const [responseError, setResponseError] = useState<string | null>(null);

  // Withdrawal state
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawRationale, setWithdrawRationale] = useState("");
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);

  const canWithdraw =
    isSubmitter &&
    ["submitted", "under_review", "needs_information"].includes(submission.status);

  const handleRespond = async (e: React.FormEvent) => {
    e.preventDefault();
    setResponseError(null);

    if (!responseMessage.trim()) {
      setResponseError("Please provide a response message for the reviewer.");
      return;
    }

    setIsResponding(true);
    try {
      const res = await respondToInformationRequestAction(submission.id, {
        response: responseMessage.trim(),
        problem: updatedProblem.trim() !== submission.problem ? updatedProblem.trim() : undefined,
        solution: updatedSolution.trim() !== submission.solution ? updatedSolution.trim() : undefined,
      });

      if (!res.success) {
        setResponseError(res.error || "Failed to submit response.");
        setIsResponding(false);
        return;
      }

      setResponseMessage("");
      router.refresh();
    } catch (err) {
      setResponseError(err instanceof Error ? err.message : "Failed to submit response.");
      setIsResponding(false);
    }
  };

  const handleWithdraw = async () => {
    setWithdrawError(null);
    setIsWithdrawing(true);

    try {
      const res = await withdrawSubmissionAction(
        submission.id,
        withdrawRationale.trim() || undefined
      );

      if (!res.success) {
        setWithdrawError(res.error || "Failed to withdraw submission.");
        setIsWithdrawing(false);
        return;
      }

      setShowWithdrawModal(false);
      router.refresh();
    } catch (err) {
      setWithdrawError(err instanceof Error ? err.message : "Failed to withdraw submission.");
      setIsWithdrawing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Needs Information Action Center */}
      {submission.status === "needs_information" && isSubmitter && (
        <Card variant="elevated" padding="lg" className="border-[var(--border-warning)] bg-[var(--warning-subtle)]/30 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-full bg-[var(--warning-subtle)] text-[var(--warning)] shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h4 className="text-[14px] font-semibold text-[var(--warning)]">
                Additional Information Requested by Crab Reviewer
              </h4>
              <p className="text-[12px] text-[var(--text-secondary)] mt-1">
                Please provide the requested details or answers below. Submitting your response will automatically return this opportunity to active review.
              </p>
            </div>
          </div>

          {responseError && (
            <div className="p-3 rounded bg-[var(--danger-subtle)] border border-[var(--border-danger)] text-[12px] text-[var(--danger)]">
              {responseError}
            </div>
          )}

          <form onSubmit={handleRespond} className="space-y-3 pt-2">
            <div className="space-y-1">
              <label className="block text-[12px] font-medium text-[var(--text-primary)]">
                Your Response & Clarifications <span className="text-[var(--danger)]">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={responseMessage}
                onChange={(e) => setResponseMessage(e.target.value)}
                placeholder="Address the reviewer's inquiries, provide additional metrics, or describe team/market updates..."
                className="w-full px-3 py-2 text-[13px] rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[var(--text-tertiary)]">
                  Update Problem Statement (Optional)
                </label>
                <textarea
                  rows={2}
                  value={updatedProblem}
                  onChange={(e) => setUpdatedProblem(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-[12px] rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[var(--text-tertiary)]">
                  Update Solution Description (Optional)
                </label>
                <textarea
                  rows={2}
                  value={updatedSolution}
                  onChange={(e) => setUpdatedSolution(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-[12px] rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="submit"
                variant="brand"
                size="sm"
                loading={isResponding}
                icon={<Send className="w-3 h-3" />}
              >
                Submit Response & Resume Review
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Withdrawal Action Bar */}
      {canWithdraw && (
        <div className="flex items-center justify-between p-3 rounded-[var(--radius-md)] bg-[var(--bg-surface-nested)] border border-[var(--border-subtle)]">
          <div className="text-[12px] text-[var(--text-secondary)]">
            <span>No longer wish to pursue Crab collaboration? You can withdraw this submission.</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setShowWithdrawModal(true)}
            className="text-[var(--text-tertiary)] hover:text-[var(--danger)]"
          >
            Withdraw Submission
          </Button>
        </div>
      )}

      {/* Withdrawal Confirmation Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <Card variant="elevated" padding="lg" className="w-full max-w-md space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-full bg-[var(--danger-subtle)] text-[var(--danger)] shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Withdraw Submission?
                </h4>
                <p className="text-[12px] text-[var(--text-secondary)] mt-1">
                  Withdrawing this opportunity will permanently halt reviewer evaluations. You retain all ownership of your ideas.
                </p>
              </div>
            </div>

            {withdrawError && (
              <div className="p-2.5 rounded bg-[var(--danger-subtle)] border border-[var(--border-danger)] text-[12px] text-[var(--danger)]">
                {withdrawError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-[var(--text-tertiary)]">
                Reason for withdrawal (optional)
              </label>
              <textarea
                rows={2}
                value={withdrawRationale}
                onChange={(e) => setWithdrawRationale(e.target.value)}
                placeholder="e.g., Pursuing an alternative direction, self-funding..."
                className="w-full px-2.5 py-1.5 text-[12px] rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowWithdrawModal(false)}
                disabled={isWithdrawing}
              >
                Keep Active
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleWithdraw}
                loading={isWithdrawing}
                icon={<XCircle className="w-3.5 h-3.5" />}
              >
                Confirm Withdrawal
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
