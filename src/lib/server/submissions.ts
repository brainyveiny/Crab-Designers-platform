import "server-only";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  verifySession,
  canAccessSubmission,
  validateAssigneeTenant,
  ForbiddenError,
  NotFoundError,
} from "@/lib/dal";
import { hasPermission } from "@/lib/permissions";
import { createProject } from "@/lib/server/projects";
import { createVenture } from "@/lib/server/ventures";
import { recordProjectEvent } from "@/lib/server/project-events";
import { SUPPORT_CATEGORIES } from "@/types";
import type {
  Submission,
  SubmissionReview,
  SubmissionOrigin,
  SubmissionStatus,
  SubmissionSupportCategory,
  SubmissionReviewAction,
  UserRole,
  User,
} from "@/types";

export const createSubmissionSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200, "Title is too long"),
  description: z.string().trim().max(2000).default(""),
  problem: z.string().trim().max(2000).default(""),
  solution: z.string().trim().max(2000).default(""),
  requestedSupport: z.array(z.enum(SUPPORT_CATEGORIES)).default([]),
  origin: z.enum(["internal", "external"]).optional(),
  idempotencyKey: z.string().trim().max(128).optional(),
});

export const updateSubmissionStatusSchema = z.object({
  status: z.enum(["under_review", "needs_information", "accepted", "rejected", "deferred"]),
  reviewerId: z.string().uuid("Invalid reviewer ID").optional(),
  rationale: z.string().trim().max(2000).optional(),
});

export const convertSubmissionSchema = z.object({
  targetType: z.enum(["project", "venture"]),
  name: z.string().trim().min(1).max(100).optional(),
  purpose: z.string().trim().max(500).optional(),
  ventureId: z.string().uuid("Invalid venture ID").optional(),
});

export const respondInformationSchema = z.object({
  response: z.string().trim().min(1, "Response message is required").max(3000),
  description: z.string().trim().max(2000).optional(),
  problem: z.string().trim().max(2000).optional(),
  solution: z.string().trim().max(2000).optional(),
});

export type CreateSubmissionInput = z.input<typeof createSubmissionSchema>;
export type UpdateSubmissionStatusInput = z.input<typeof updateSubmissionStatusSchema>;
export type ConvertSubmissionInput = z.input<typeof convertSubmissionSchema>;
export type RespondInformationInput = z.input<typeof respondInformationSchema>;

function mapSubmissionRow(row: Record<string, unknown>): Submission {
  return {
    id: row.id as string,
    companyId: row.company_id as string,
    origin: row.origin as SubmissionOrigin,
    submitterId: row.submitter_id as string,
    title: row.title as string,
    description: (row.description as string) || "",
    problem: (row.problem as string) || "",
    solution: (row.solution as string) || "",
    requestedSupport: (row.requested_support as SubmissionSupportCategory[]) || [],
    status: row.status as SubmissionStatus,
    reviewerId: (row.reviewer_id as string) || null,
    decisionRationale: (row.decision_rationale as string) || null,
    decisionDate: (row.decision_date as string) || null,
    convertedEntityType: (row.converted_entity_type as "project" | "venture") || null,
    convertedEntityId: (row.converted_entity_id as string) || null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function mapReviewRow(row: Record<string, unknown>): SubmissionReview {
  return {
    id: row.id as string,
    submissionId: row.submission_id as string,
    companyId: row.company_id as string,
    actorId: row.actor_id as string,
    action: row.action as SubmissionReviewAction,
    fromStatus: row.from_status as string,
    toStatus: row.to_status as string,
    rationale: (row.rationale as string) || null,
    isInternal: Boolean(row.is_internal),
    createdAt: row.created_at as string,
  };
}

function createHydratedUser(id: string, name: string, email: string, role: UserRole): User {
  return {
    id,
    name: name || "User",
    email: email || "",
    role: role || "member",
    status: "active",
    avatarUrl: null,
    timezone: "UTC",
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
}

async function hydrateSubmissionsUsers(submissions: Submission[], companyId: string): Promise<Submission[]> {
  if (submissions.length === 0) return submissions;
  const userIds = Array.from(
    new Set(
      submissions
        .flatMap((s) => [s.submitterId, s.reviewerId])
        .filter((id): id is string => Boolean(id))
    )
  );

  if (userIds.length === 0) return submissions;

  try {
    const supabase = await createClient();
    const { data: users } = await supabase
      .from("users")
      .select("id, name, email, role")
      .in("id", userIds)
      .eq("company_id", companyId);

    if (!users || users.length === 0) return submissions;

    const userMap = new Map(users.map((u: Record<string, unknown>) => [u.id as string, u]));

    return submissions.map((s) => {
      const subUser = userMap.get(s.submitterId);
      const revUser = s.reviewerId ? userMap.get(s.reviewerId) : undefined;

      return {
        ...s,
        submitter: subUser
          ? createHydratedUser(
              s.submitterId,
              subUser.name as string,
              subUser.email as string,
              (subUser.role as UserRole) || "creator"
            )
          : undefined,
        reviewer: revUser
          ? createHydratedUser(
              s.reviewerId!,
              revUser.name as string,
              revUser.email as string,
              (revUser.role as UserRole) || "member"
            )
          : undefined,
      };
    });
  } catch {
    // If user hydration fails or in mock test environment without users table populated
    return submissions;
  }
}

/**
 * Creates a new submission (internally initiated opportunity or external creator submission).
 */
export async function createSubmission(input: CreateSubmissionInput): Promise<Submission> {
  const session = await verifySession();
  const parsed = createSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  // Determine origin: external creators are strictly forced to 'external'
  const isCreatorRole = session.profile.role === "creator";
  const origin: SubmissionOrigin = isCreatorRole ? "external" : parsed.data.origin || "internal";

  // Enforce create_submission permission
  if (!hasPermission(session, "create_submission", { submissionOrigin: origin })) {
    throw new ForbiddenError("Permission denied: action 'create_submission' is not permitted.");
  }

  const supabase = await createClient();

  const submissionPayload = {
    company_id: session.profile.companyId,
    submitter_id: session.authUserId,
    origin,
    title: parsed.data.title,
    description: parsed.data.description,
    problem: parsed.data.problem,
    solution: parsed.data.solution,
    requested_support: parsed.data.requestedSupport,
    status: "submitted",
  };

  // Attempt atomic transaction via create_submission_tx
  try {
    const { data: rpcRes, error: rpcErr } = await supabase.rpc("create_submission_tx", {
      p_title: parsed.data.title,
      p_description: parsed.data.description || "",
      p_problem: parsed.data.problem || "",
      p_solution: parsed.data.solution || "",
      p_requested_support: parsed.data.requestedSupport || [],
      p_origin: origin,
      p_idempotency_key: parsed.data.idempotencyKey || null,
      p_caller_id: session.authUserId,
    });

    if (!rpcErr && rpcRes?.success && rpcRes.submission) {
      revalidatePath("/submissions");
      revalidatePath("/review");
      return mapSubmissionRow(rpcRes.submission as Record<string, unknown>);
    }
  } catch (err) {
    console.warn("[RPC] create_submission_tx fallback to direct insert:", err);
  }

  // Fallback idempotency check
  if (parsed.data.idempotencyKey) {
    const { data: existingAudit } = await supabase
      .from("audit_logs")
      .select("entity_id")
      .eq("company_id", session.profile.companyId)
      .eq("action", "create")
      .eq("entity_type", "submission")
      .contains("metadata", { idempotencyKey: parsed.data.idempotencyKey })
      .maybeSingle();

    if (existingAudit?.entity_id) {
      const { data: existingSub } = await supabase
        .from("submissions")
        .select("*")
        .eq("id", existingAudit.entity_id)
        .single();
      if (existingSub) {
        return mapSubmissionRow(existingSub);
      }
    }
  }

  const { data: submission, error } = await supabase
    .from("submissions")
    .insert(submissionPayload)
    .select()
    .single();

  if (error || !submission) {
    throw new Error(`Failed to create submission: ${error?.message || "Unknown error"}`);
  }

  // Insert initial lifecycle record in submission_reviews (creator visible)
  await supabase.from("submission_reviews").insert({
    submission_id: submission.id,
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "submit",
    from_status: "none",
    to_status: "submitted",
    rationale: "Initial opportunity submission.",
    is_internal: false,
  });

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "create",
    entity_type: "submission",
    entity_id: submission.id,
    metadata: {
      idempotencyKey: parsed.data.idempotencyKey || null,
    },
    after_state: {
      title: submission.title,
      origin: submission.origin,
      status: submission.status,
    },
  });

  revalidatePath("/submissions");
  revalidatePath("/review");
  return mapSubmissionRow(submission);
}

/**
 * Fetches submissions filtered by company and user permissions.
 * Includes bounded query limits, category filtering, reviewer filtering, and user hydration.
 */
export async function getSubmissions(filter?: {
  origin?: SubmissionOrigin;
  status?: SubmissionStatus;
  mySubmissionsOnly?: boolean;
  category?: SubmissionSupportCategory;
  reviewerId?: string;
  limit?: number;
  offset?: number;
}): Promise<Submission[]> {
  const session = await verifySession();
  const supabase = await createClient();

  let query = supabase
    .from("submissions")
    .select("*")
    .eq("company_id", session.profile.companyId);

  const isPrivileged = ["founder", "admin"].includes(session.profile.role);
  const isCreator = session.profile.role === "creator";

  // Confidentiality: External creators can strictly ONLY see their own submissions
  if (isCreator || filter?.mySubmissionsOnly) {
    query = query.eq("submitter_id", session.authUserId);
  } else if (!isPrivileged) {
    // Internal team members: own submissions, or internal submissions, or assigned reviews
    query = query.or(
      `submitter_id.eq.${session.authUserId},reviewer_id.eq.${session.authUserId},origin.eq.internal`
    );
  }

  if (filter?.origin) {
    query = query.eq("origin", filter.origin);
  }

  if (filter?.status) {
    query = query.eq("status", filter.status);
  }

  if (filter?.reviewerId) {
    query = query.eq("reviewer_id", filter.reviewerId);
  }

  const limit = Math.min(filter?.limit || 50, 100);
  const offset = filter?.offset || 0;

  if (typeof (query as unknown as Record<string, unknown>).range === "function") {
    query = (query as unknown as { range: (from: number, to: number) => typeof query }).range(
      offset,
      offset + limit - 1
    );
  }

  const { data, error } = await query.order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch submissions: ${error.message}`);
  }

  let mappedList = (data || []).map(mapSubmissionRow);

  if (filter?.category) {
    mappedList = mappedList.filter((s) => s.requestedSupport.includes(filter.category!));
  }

  return hydrateSubmissionsUsers(mappedList, session.profile.companyId);
}

/**
 * Fetches a single submission by ID, verifying authorized view access and hydrating users.
 */
export async function getSubmissionById(id: string): Promise<Submission> {
  const { session } = await canAccessSubmission(id, "view");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("submissions")
    .select("*")
    .eq("id", id)
    .eq("company_id", session.profile.companyId)
    .single();

  if (error || !data) {
    throw new NotFoundError("Submission not found or inaccessible.");
  }

  const mapped = mapSubmissionRow(data);
  const [hydrated] = await hydrateSubmissionsUsers([mapped], session.profile.companyId);
  return hydrated || mapped;
}

/**
 * Fetches the review and decision history for a submission.
 * Strictly separates internal review notes from creator-visible entries at the server boundary.
 */
export async function getSubmissionReviews(submissionId: string): Promise<SubmissionReview[]> {
  const { session, submission } = await canAccessSubmission(submissionId, "view");
  const supabase = await createClient();

  const isPrivileged = ["founder", "admin"].includes(session.profile.role);
  const isReviewer = submission.reviewer_id === session.authUserId;
  const isInternalOpportunityReviewer =
    submission.origin === "internal" && ["manager", "member"].includes(session.profile.role);
  const canSeeInternalNotes = isPrivileged || isReviewer || isInternalOpportunityReviewer;

  let query = supabase
    .from("submission_reviews")
    .select("*")
    .eq("submission_id", submissionId)
    .eq("company_id", session.profile.companyId)
    .order("created_at", { ascending: true });

  if (!canSeeInternalNotes) {
    query = query.eq("is_internal", false);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch submission review history: ${error.message}`);
  }

  let reviews = (data || []).map(mapReviewRow);

  // Strict defensive filter at server boundary:
  if (!canSeeInternalNotes) {
    reviews = reviews.filter((r) => !r.isInternal);
  }

  // Hydrate review actor names if possible
  if (reviews.length > 0) {
    try {
      const actorIds = Array.from(new Set(reviews.map((r) => r.actorId)));
      const { data: actors } = await supabase
        .from("users")
        .select("id, name, email, role")
        .in("id", actorIds)
        .eq("company_id", session.profile.companyId);

      if (actors && actors.length > 0) {
        const actorMap = new Map(actors.map((a: Record<string, unknown>) => [a.id as string, a]));
        reviews = reviews.map((r) => {
          const act = actorMap.get(r.actorId);
          return {
            ...r,
            actor: act
              ? createHydratedUser(
                  r.actorId,
                  (act.name as string) || "Reviewer",
                  (act.email as string) || "",
                  (act.role as UserRole) || "member"
                )
              : undefined,
          };
        });
      }
    } catch {
      // Continue with unhydrated reviews if users query fails
    }
  }

  return reviews;
}

/**
 * Updates a submission's review status according to valid state machine transitions.
 * Authorized for founders, admins, or assigned reviewers.
 */
export async function updateSubmissionReviewStatus(
  id: string,
  input: UpdateSubmissionStatusInput
): Promise<Submission> {
  const { session, submission } = await canAccessSubmission(id, "review");
  const parsed = updateSubmissionStatusSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const currentStatus = submission.status as SubmissionStatus;
  const targetStatus = parsed.data.status;

  // Validate state machine transitions
  const validTransitions: Record<SubmissionStatus, SubmissionStatus[]> = {
    submitted: ["under_review", "rejected", "deferred"],
    under_review: ["needs_information", "accepted", "rejected", "deferred"],
    needs_information: ["under_review"],
    accepted: [],
    rejected: [],
    deferred: ["under_review"],
    withdrawn: [],
  };

  if (!validTransitions[currentStatus]?.includes(targetStatus)) {
    throw new Error(
      `Invalid lifecycle transition: cannot move submission from '${currentStatus}' to '${targetStatus}'.`
    );
  }

  // Decisions require rationale
  if (["rejected", "deferred", "needs_information"].includes(targetStatus) && !parsed.data.rationale?.trim()) {
    throw new Error(`A rationale is required when transitioning to '${targetStatus}'.`);
  }

  const supabase = await createClient();

  let reviewAction: SubmissionReviewAction = "start_review";
  if (targetStatus === "needs_information") reviewAction = "request_information";
  else if (targetStatus === "accepted") reviewAction = "accept";
  else if (targetStatus === "rejected") reviewAction = "reject";
  else if (targetStatus === "deferred") reviewAction = "defer";
  else if (targetStatus === "under_review" && currentStatus === "needs_information") {
    reviewAction = "respond_information";
  }

  const isTerminalDecision = ["accepted", "rejected", "deferred"].includes(targetStatus);
  const now = new Date().toISOString();

  const updatePayload: Record<string, unknown> = {
    status: targetStatus,
    decision_rationale: parsed.data.rationale || submission.decision_rationale || null,
    decision_date: isTerminalDecision ? now : null,
  };

  if (parsed.data.reviewerId) {
    updatePayload.reviewer_id = parsed.data.reviewerId;
  } else if (!submission.reviewer_id) {
    updatePayload.reviewer_id = session.authUserId;
  }

  // Attempt atomic transaction via update_submission_status_tx
  try {
    const { data: rpcRes, error: rpcErr } = await supabase.rpc("update_submission_status_tx", {
      p_submission_id: id,
      p_target_status: targetStatus,
      p_rationale: parsed.data.rationale || null,
      p_reviewer_id: parsed.data.reviewerId || null,
      p_idempotency_key: `crab:review:${id}:${targetStatus}:${Date.now()}`,
      p_caller_id: session.authUserId,
    });

    if (!rpcErr && rpcRes?.success && rpcRes.submission) {
      revalidatePath("/submissions");
      revalidatePath(`/submissions/${id}`);
      revalidatePath("/review");
      return mapSubmissionRow(rpcRes.submission as Record<string, unknown>);
    }
  } catch (err) {
    console.warn("[RPC] update_submission_status_tx fallback to multi-step:", err);
  }

  const updateBuilder = supabase
    .from("submissions")
    .update(updatePayload)
    .eq("id", id)
    .eq("company_id", session.profile.companyId)
    .eq("status", currentStatus);

  const { data: updated, error } = await updateBuilder
    .select()
    .single();

  if (error || !updated) {
    throw new Error(`Failed to update submission status: ${error?.message || "Conflict: submission was modified concurrently."}`);
  }

  // Insert review event (creator visible official decision / request)
  await supabase.from("submission_reviews").insert({
    submission_id: id,
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: reviewAction,
    from_status: currentStatus,
    to_status: targetStatus,
    rationale: parsed.data.rationale || null,
    is_internal: false,
  });

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "update",
    entity_type: "submission",
    entity_id: id,
    after_state: {
      status: targetStatus,
      rationale: parsed.data.rationale,
    },
  });

  revalidatePath("/submissions");
  revalidatePath(`/submissions/${id}`);
  revalidatePath("/review");
  return mapSubmissionRow(updated);
}

/**
 * Adds an internal review note accessible exclusively to authorized internal reviewers.
 * Never exposed to external creators.
 */
export async function addInternalReviewNote(
  submissionId: string,
  note: string
): Promise<SubmissionReview> {
  const { session, submission } = await canAccessSubmission(submissionId, "review");
  const trimmed = note?.trim();
  if (!trimmed) {
    throw new Error("Internal review note cannot be empty.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("submission_reviews")
    .insert({
      submission_id: submissionId,
      company_id: session.profile.companyId,
      actor_id: session.authUserId,
      action: "internal_note",
      from_status: submission.status,
      to_status: submission.status,
      rationale: trimmed,
      is_internal: true,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to record internal note: ${error?.message || "Unknown error"}`);
  }

  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "create",
    entity_type: "submission_review",
    entity_id: data.id,
    metadata: {
      submissionId,
      action: "internal_note",
      isInternal: true,
    },
  });

  revalidatePath(`/submissions/${submissionId}`);
  revalidatePath(`/review/${submissionId}`);
  return mapReviewRow(data);
}

/**
 * Allows submitter to respond to an information request from a reviewer,
 * transitioning the submission back to 'under_review'.
 */
export async function respondToInformationRequest(
  id: string,
  input: RespondInformationInput
): Promise<Submission> {
  const { session, submission } = await canAccessSubmission(id, "view");

  if (submission.submitter_id !== session.authUserId) {
    throw new ForbiddenError("Only the opportunity submitter can respond to information requests.");
  }

  if (submission.status !== "needs_information") {
    throw new Error(
      `Cannot respond to information request: submission is currently in '${submission.status}' status, not 'needs_information'.`
    );
  }

  const parsed = respondInformationSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const supabase = await createClient();
  const updatePayload: Record<string, unknown> = {
    status: "under_review",
    updated_at: new Date().toISOString(),
  };

  if (parsed.data.description?.trim()) updatePayload.description = parsed.data.description.trim();
  if (parsed.data.problem?.trim()) updatePayload.problem = parsed.data.problem.trim();
  if (parsed.data.solution?.trim()) updatePayload.solution = parsed.data.solution.trim();

  const { data: updated, error } = await supabase
    .from("submissions")
    .update(updatePayload)
    .eq("id", id)
    .eq("company_id", session.profile.companyId)
    .select()
    .single();

  if (error || !updated) {
    throw new Error(`Failed to update submission: ${error?.message || "Unknown error"}`);
  }

  await supabase.from("submission_reviews").insert({
    submission_id: id,
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "respond_information",
    from_status: "needs_information",
    to_status: "under_review",
    rationale: parsed.data.response,
    is_internal: false,
  });

  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "update",
    entity_type: "submission",
    entity_id: id,
    after_state: {
      action: "respond_information",
      fromStatus: "needs_information",
      toStatus: "under_review",
    },
  });

  revalidatePath("/submissions");
  revalidatePath(`/submissions/${id}`);
  revalidatePath("/review");
  return mapSubmissionRow(updated);
}

/**
 * Assigns an internal reviewer to a submission.
 */
export async function assignSubmissionReviewer(
  id: string,
  reviewerId: string
): Promise<Submission> {
  const { session } = await canAccessSubmission(id, "review");
  await validateAssigneeTenant(reviewerId, session.profile.companyId);

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("submissions")
    .update({ reviewer_id: reviewerId, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("company_id", session.profile.companyId)
    .select()
    .single();

  if (error || !updated) {
    throw new Error(`Failed to assign reviewer: ${error?.message || "Unknown error"}`);
  }

  revalidatePath("/submissions");
  revalidatePath(`/submissions/${id}`);
  revalidatePath("/review");
  return mapSubmissionRow(updated);
}

/**
 * Allows submitter (or admin) to withdraw a pending submission.
 */
export async function withdrawSubmission(id: string, rationale?: string): Promise<Submission> {
  const { session, submission, isSubmitter } = await canAccessSubmission(id, "view");

  const isPrivileged = ["founder", "admin"].includes(session.profile.role);
  if (!isSubmitter && !isPrivileged) {
    throw new ForbiddenError("Only the submitter or a workspace administrator can withdraw a submission.");
  }

  const currentStatus = submission.status as SubmissionStatus;
  const allowedWithdrawStates: SubmissionStatus[] = ["submitted", "under_review", "needs_information"];

  if (!allowedWithdrawStates.includes(currentStatus)) {
    throw new Error(`Cannot withdraw submission with status '${currentStatus}'.`);
  }

  const supabase = await createClient();

  const { data: updated, error } = await supabase
    .from("submissions")
    .update({
      status: "withdrawn",
      decision_rationale: rationale || "Withdrawn by submitter.",
      decision_date: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("company_id", session.profile.companyId)
    .select()
    .single();

  if (error || !updated) {
    throw new Error(`Failed to withdraw submission: ${error?.message || "Unknown error"}`);
  }

  await supabase.from("submission_reviews").insert({
    submission_id: id,
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "withdraw",
    from_status: currentStatus,
    to_status: "withdrawn",
    rationale: rationale || "Withdrawn by submitter.",
    is_internal: false,
  });

  revalidatePath("/submissions");
  revalidatePath(`/submissions/${id}`);
  revalidatePath("/review");
  return mapSubmissionRow(updated);
}

/**
 * Converts an accepted submission into a project or venture.
 * Explicit, authorized operation that links the entities and prevents duplicate conversion.
 */
export async function convertSubmission(
  id: string,
  input: ConvertSubmissionInput
): Promise<{ submission: Submission; entityId: string; entityType: "project" | "venture" }> {
  const { session, submission } = await canAccessSubmission(id, "convert");

  const currentStatus = submission.status as SubmissionStatus;
  if (currentStatus !== "accepted") {
    throw new Error(
      `Cannot convert submission with status '${currentStatus}'. Only 'accepted' submissions can be converted.`
    );
  }

  if (submission.converted_entity_id || submission.converted_entity_type) {
    throw new Error(
      `Submission has already been converted to a ${submission.converted_entity_type} (ID: ${submission.converted_entity_id}). Duplicate conversion prevented.`
    );
  }

  const parsed = convertSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const targetType = parsed.data.targetType;

  // Authorization enforcement: Converting to a new Venture requires Founder or Admin role
  if (targetType === "venture" && !["founder", "admin"].includes(session.profile.role)) {
    throw new ForbiddenError(
      "Converting an opportunity into a new Venture requires Founder or Admin authorization. Managers may only convert opportunities into Projects."
    );
  }

  // Converting to a Project requires Founder, Admin, or Manager role
  if (targetType === "project" && !["founder", "admin", "manager"].includes(session.profile.role)) {
    throw new ForbiddenError(
      "Insufficient permissions to convert a submission into a project."
    );
  }

  // Attempt atomic transaction via convert_submission_tx
  const supabase = await createClient();
  try {
    const { data: rpcRes, error: rpcErr } = await supabase.rpc("convert_submission_tx", {
      p_submission_id: id,
      p_target_type: targetType,
      p_name: parsed.data.name || submission.title,
      p_purpose: parsed.data.purpose || submission.description || "Project originated from accepted opportunity.",
      p_venture_id: parsed.data.ventureId || null,
      p_idempotency_key: `crab:convert:${id}:${targetType}`,
      p_caller_id: session.authUserId,
    });

    if (!rpcErr && rpcRes?.success && rpcRes.entity_id) {
      const { data: latestSubmission } = await supabase
        .from("submissions")
        .select("*")
        .eq("id", id)
        .single();

      revalidatePath("/submissions");
      revalidatePath(`/submissions/${id}`);
      revalidatePath("/review");
      revalidatePath(targetType === "project" ? "/projects" : "/");

      return {
        submission: mapSubmissionRow(latestSubmission || {
          ...submission,
          converted_entity_type: targetType,
          converted_entity_id: rpcRes.entity_id,
        }),
        entityId: rpcRes.entity_id,
        entityType: targetType,
      };
    }
  } catch (err) {
    console.warn("[RPC] convert_submission_tx fallback to multi-step:", err);
  }

  let createdEntityId: string;

  if (targetType === "project") {
    const project = await createProject({
      name: parsed.data.name || submission.title,
      purpose: parsed.data.purpose || submission.description || "Project originated from accepted opportunity.",
      ventureId: parsed.data.ventureId,
    });
    createdEntityId = project.id;
  } else {
    const baseSlug = (parsed.data.name || submission.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);
    const slug = `${baseSlug || "venture"}-${Date.now().toString(36)}`;

    const venture = await createVenture({
      name: parsed.data.name || submission.title,
      slug,
      description: parsed.data.purpose || submission.description || "Venture originated from accepted opportunity.",
      status: "discovery",
      origin: submission.origin === "external" ? "creator" : "internal",
      sourceSubmissionId: submission.id,
      leadId: session.authUserId,
    });
    createdEntityId = venture.id;
  }

  // Already initialized above
  // supabase = await createClient();

  const conversionBuilder = supabase
    .from("submissions")
    .update({
      converted_entity_type: targetType,
      converted_entity_id: createdEntityId,
    })
    .eq("id", id)
    .eq("company_id", session.profile.companyId)
    .is("converted_entity_id", null);

  const { data: updatedSubmission, error: updateErr } = await conversionBuilder
    .select()
    .single();

  if (updateErr || !updatedSubmission) {
    throw new Error(`Failed to update conversion link on submission: ${updateErr?.message || "Conflict: submission has already been converted."}`);
  }

  // Insert review event
  await supabase.from("submission_reviews").insert({
    submission_id: id,
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "convert",
    from_status: submission.status,
    to_status: submission.status,
    rationale: `Converted accepted submission to ${targetType} (ID: ${createdEntityId}).`,
    is_internal: false,
  });

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "update",
    entity_type: "submission",
    entity_id: id,
    after_state: {
      converted_entity_type: targetType,
      converted_entity_id: createdEntityId,
    },
  });

  // Unified immutable project event ledger (if target is project)
  if (targetType === "project") {
    try {
      await recordProjectEvent({
        projectId: createdEntityId,
        companyId: session.profile.companyId,
        eventType: "concept_proposed",
        actorType: "authenticated_user",
        actorId: session.authUserId,
        actorName: session.profile.fullName || session.profile.email,
        sourceSystem: "crab",
        relatedEntityType: "submission",
        relatedEntityId: id,
        title: `Concept proposed: ${submission.title}`,
        summary: submission.description || "Project originated from accepted opportunity proposal.",
        structuredDetails: {
          sourceSubmissionId: id,
          origin: submission.origin,
        },
        evidenceReferences: [{
          title: submission.title,
          type: "crab_submission",
          id: id,
        }],
        idempotencyKey: `crab:concept_proposed:${createdEntityId}`,
      });
    } catch (err) {
      console.error("[EVENT LEDGER] Failed to record concept_proposed event:", err);
    }
  }

  revalidatePath("/submissions");
  revalidatePath(`/submissions/${id}`);
  revalidatePath("/review");
  revalidatePath(targetType === "project" ? "/projects" : "/");

  return {
    submission: mapSubmissionRow(updatedSubmission),
    entityId: createdEntityId,
    entityType: targetType,
  };
}
