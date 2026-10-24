"use server";

import { revalidatePath } from "next/cache";
import {
  createSubmission,
  updateSubmissionReviewStatus,
  respondToInformationRequest,
  addInternalReviewNote,
  assignSubmissionReviewer,
  withdrawSubmission,
  convertSubmission,
  type CreateSubmissionInput,
  type UpdateSubmissionStatusInput,
  type RespondInformationInput,
  type ConvertSubmissionInput,
} from "@/lib/server/submissions";
import type { Submission, SubmissionReview } from "@/types";

export type ActionResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

/**
 * Server action: Submit a new internal or external opportunity.
 */
export async function createSubmissionAction(
  input: CreateSubmissionInput
): Promise<ActionResult<Submission>> {
  try {
    const submission = await createSubmission(input);
    revalidatePath("/submissions");
    revalidatePath("/review");
    return { success: true, data: submission };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create submission.";
    return { success: false, error: message };
  }
}

/**
 * Server action: Update review status (under_review, needs_information, accepted, rejected, deferred).
 */
export async function updateSubmissionStatusAction(
  id: string,
  input: UpdateSubmissionStatusInput
): Promise<ActionResult<Submission>> {
  try {
    const updated = await updateSubmissionReviewStatus(id, input);
    revalidatePath("/submissions");
    revalidatePath(`/submissions/${id}`);
    revalidatePath("/review");
    revalidatePath(`/review/${id}`);
    return { success: true, data: updated };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update review status.";
    return { success: false, error: message };
  }
}

/**
 * Server action: Submitter responds to reviewer's information request.
 */
export async function respondToInformationRequestAction(
  id: string,
  input: RespondInformationInput
): Promise<ActionResult<Submission>> {
  try {
    const updated = await respondToInformationRequest(id, input);
    revalidatePath("/submissions");
    revalidatePath(`/submissions/${id}`);
    revalidatePath("/review");
    revalidatePath(`/review/${id}`);
    return { success: true, data: updated };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to submit response.";
    return { success: false, error: message };
  }
}

/**
 * Server action: Reviewer adds an internal deliberation note.
 */
export async function addInternalReviewNoteAction(
  submissionId: string,
  note: string
): Promise<ActionResult<SubmissionReview>> {
  try {
    const reviewNote = await addInternalReviewNote(submissionId, note);
    revalidatePath(`/submissions/${submissionId}`);
    revalidatePath(`/review/${submissionId}`);
    return { success: true, data: reviewNote };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to add internal note.";
    return { success: false, error: message };
  }
}

/**
 * Server action: Assign internal reviewer to a submission.
 */
export async function assignSubmissionReviewerAction(
  id: string,
  reviewerId: string
): Promise<ActionResult<Submission>> {
  try {
    const updated = await assignSubmissionReviewer(id, reviewerId);
    revalidatePath("/submissions");
    revalidatePath(`/submissions/${id}`);
    revalidatePath("/review");
    revalidatePath(`/review/${id}`);
    return { success: true, data: updated };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to assign reviewer.";
    return { success: false, error: message };
  }
}

/**
 * Server action: Submitter or admin withdraws a submission.
 */
export async function withdrawSubmissionAction(
  id: string,
  rationale?: string
): Promise<ActionResult<Submission>> {
  try {
    const updated = await withdrawSubmission(id, rationale);
    revalidatePath("/submissions");
    revalidatePath(`/submissions/${id}`);
    revalidatePath("/review");
    revalidatePath(`/review/${id}`);
    return { success: true, data: updated };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to withdraw submission.";
    return { success: false, error: message };
  }
}

/**
 * Server action: Convert an accepted submission into a project or venture.
 */
export async function convertSubmissionAction(
  id: string,
  input: ConvertSubmissionInput
): Promise<ActionResult<{ submission: Submission; entityId: string; entityType: "project" | "venture" }>> {
  try {
    const result = await convertSubmission(id, input);
    revalidatePath("/submissions");
    revalidatePath(`/submissions/${id}`);
    revalidatePath("/review");
    revalidatePath(`/review/${id}`);
    revalidatePath("/projects");
    return { success: true, data: result };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to convert submission.";
    return { success: false, error: message };
  }
}
