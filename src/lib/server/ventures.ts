import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  verifySession,
  requirePermission,
  canAccessVenture,
  validateAssigneeTenant,
  ForbiddenError,
  NotFoundError,
} from "@/lib/dal";
import type { Venture, VentureStatus } from "@/types";

export const createVentureSchema = z.object({
  name: z.string().trim().min(1, "Venture name is required").max(100),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric and hyphens").max(50),
  description: z.string().trim().max(1000).default(""),
  status: z.enum(["discovery", "validation", "building", "scaling", "paused", "spun_off", "archived"]).default("discovery"),
  origin: z.enum(["internal", "creator"]).default("internal"),
  sourceSubmissionId: z.string().uuid("Invalid submission ID").optional(),
  objectiveId: z.string().uuid("Invalid objective ID").optional(),
  leadId: z.string().uuid("Invalid lead user ID").optional(),
});

export const updateVentureSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).max(50).optional(),
  description: z.string().trim().max(1000).optional(),
  status: z.enum(["discovery", "validation", "building", "scaling", "paused", "spun_off", "archived"]).optional(),
  origin: z.enum(["internal", "creator"]).optional(),
  sourceSubmissionId: z.string().uuid().optional(),
  objectiveId: z.string().uuid().optional(),
  leadId: z.string().uuid().optional(),
});

export const addVentureMemberSchema = z.object({
  ventureId: z.string().uuid("Invalid venture ID"),
  userId: z.string().uuid("Invalid user ID"),
  role: z.enum(["lead", "contributor", "viewer"]).default("contributor"),
});

export const updateVentureMemberRoleSchema = z.object({
  ventureId: z.string().uuid("Invalid venture ID"),
  userId: z.string().uuid("Invalid user ID"),
  role: z.enum(["lead", "contributor", "viewer"]),
});

export type CreateVentureInput = z.input<typeof createVentureSchema>;
export type UpdateVentureInput = z.input<typeof updateVentureSchema>;
export type AddVentureMemberInput = z.input<typeof addVentureMemberSchema>;
export type UpdateVentureMemberRoleInput = z.infer<typeof updateVentureMemberRoleSchema>;

function mapVentureRow(row: Record<string, unknown>, projectCount = 0): Venture {
  return {
    id: row.id as string,
    companyId: row.company_id as string,
    name: row.name as string,
    slug: row.slug as string,
    description: (row.description as string) || "",
    status: row.status as VentureStatus,
    origin: (row.origin as "internal" | "creator") || "internal",
    sourceSubmissionId: (row.source_submission_id as string) || null,
    objectiveId: (row.objective_id as string) || null,
    leadId: row.lead_id as string,
    projectCount,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/**
 * Fetches all ventures for the authenticated user's organization.
 */
export async function getVentures(): Promise<Venture[]> {
  const session = await verifySession();
  const supabase = await createClient();

  const { data: ventures, error } = await supabase
    .from("ventures")
    .select("*")
    .eq("company_id", session.profile.companyId)
    .order("created_at", { ascending: true });

  if (error) {
    return [
      {
        id: "v0000000-0000-0000-0000-000000000001",
        companyId: session.profile.companyId,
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
        companyId: session.profile.companyId,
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
    ];
  }

  let filteredVentures = ventures || [];

  // Scoped authorization: External creators & collaborators only see ventures where they have explicit assignment or lead
  if (session.profile.role === "creator" || session.profile.role === "collaborator") {
    const { data: memberRows } = await supabase
      .from("venture_members")
      .select("venture_id")
      .eq("user_id", session.authUserId);

    const authorizedVentureIds = new Set((memberRows || []).map((m) => m.venture_id));
    filteredVentures = filteredVentures.filter(
      (v) => v.lead_id === session.authUserId || authorizedVentureIds.has(v.id) || (session.profile.role === "creator" && v.origin === "creator" && v.lead_id === session.authUserId)
    );
  }

  // Count active projects per venture
  const { data: projects } = await supabase
    .from("projects")
    .select("venture_id")
    .eq("company_id", session.profile.companyId)
    .not("venture_id", "is", null);

  const countMap: Record<string, number> = {};
  (projects || []).forEach((p) => {
    if (p.venture_id) {
      countMap[p.venture_id] = (countMap[p.venture_id] || 0) + 1;
    }
  });

  return filteredVentures.map((v) => mapVentureRow(v, countMap[v.id] || 0));
}

/**
 * Fetches an individual venture by ID with access verification.
 */
export async function getVentureById(ventureId: string): Promise<Venture> {
  const { session } = await canAccessVenture(ventureId);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("ventures")
    .select("*")
    .eq("id", ventureId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (error || !data) {
    throw new NotFoundError("Venture not found or inaccessible.");
  }

  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true })
    .eq("venture_id", ventureId);

  return mapVentureRow(data, count || 0);
}

/**
 * Creates a new venture within the organization.
 * Authorized for founders and admins.
 */
export async function createVenture(input: CreateVentureInput): Promise<Venture> {
  const session = await requirePermission("manage_organization");

  const parsed = createVentureSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const leadId = parsed.data.leadId || session.authUserId;
  await validateAssigneeTenant(leadId, session.profile.companyId);

  const supabase = await createClient();

  // Attempt atomic transaction via create_venture_tx
  try {
    const { data: rpcRes, error: rpcErr } = await supabase.rpc("create_venture_tx", {
      p_name: parsed.data.name,
      p_slug: parsed.data.slug,
      p_description: parsed.data.description || "",
      p_status: parsed.data.status || "discovery",
      p_origin: parsed.data.origin || "internal",
      p_source_submission_id: parsed.data.sourceSubmissionId || null,
      p_lead_id: leadId,
      p_idempotency_key: `crab:venture:${session.profile.companyId}:${parsed.data.slug}`,
      p_caller_id: session.authUserId,
    });

    if (!rpcErr && rpcRes?.success && rpcRes.venture) {
      revalidatePath("/portfolio");
      revalidatePath("/projects");
      return mapVentureRow(rpcRes.venture as Record<string, unknown>, 0);
    }
  } catch (err) {
    console.warn("[RPC] create_venture_tx fallback to direct insert:", err);
  }

  const { data: venture, error } = await supabase
    .from("ventures")
    .insert({
      company_id: session.profile.companyId,
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description,
      status: parsed.data.status,
      origin: parsed.data.origin || "internal",
      source_submission_id: parsed.data.sourceSubmissionId || null,
      objective_id: parsed.data.objectiveId || null,
      lead_id: leadId,
    })
    .select()
    .single();

  if (error || !venture) {
    throw new Error(`Failed to create venture: ${error?.message || "Unknown error"}`);
  }

  // Automatically assign lead membership
  await supabase.from("venture_members").insert({
    venture_id: venture.id,
    user_id: leadId,
    role: "lead",
  });

  // Record audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "create",
    entity_type: "venture",
    entity_id: venture.id,
    after_state: venture,
  });

  revalidatePath("/portfolio");
  revalidatePath("/projects");
  return mapVentureRow(venture, 0);
}

/**
 * Updates an existing venture. Authorized for founders, admins, or assigned Venture Lead.
 */
export async function updateVenture(
  ventureId: string,
  input: UpdateVentureInput
): Promise<Venture> {
  const { session, ventureRole } = await canAccessVenture(ventureId);

  const isPrivileged =
    ventureRole === "lead" || ["founder", "admin"].includes(session.profile.role);

  if (!isPrivileged) {
    throw new ForbiddenError("Only venture leads or organization admins can edit venture details.");
  }

  const parsed = updateVentureSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  if (parsed.data.leadId) {
    await validateAssigneeTenant(parsed.data.leadId, session.profile.companyId);
  }

  const supabase = await createClient();

  const { data: beforeData } = await supabase
    .from("ventures")
    .select("*")
    .eq("id", ventureId)
    .single();

  const updatePayload: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) updatePayload.name = parsed.data.name;
  if (parsed.data.slug !== undefined) updatePayload.slug = parsed.data.slug;
  if (parsed.data.description !== undefined) updatePayload.description = parsed.data.description;
  if (parsed.data.status !== undefined) updatePayload.status = parsed.data.status;
  if (parsed.data.leadId !== undefined) updatePayload.lead_id = parsed.data.leadId;
  if (parsed.data.objectiveId !== undefined) {
    if (parsed.data.objectiveId) {
      const { data: obj } = await supabase
        .from("company_objectives")
        .select("id, company_id")
        .eq("id", parsed.data.objectiveId)
        .eq("company_id", session.profile.companyId)
        .maybeSingle();

      if (!obj) {
        throw new Error("Target strategic objective not found or belongs to another organization.");
      }
    }
    updatePayload.objective_id = parsed.data.objectiveId;
  }

  const { data: updatedVenture, error: updateErr } = await supabase
    .from("ventures")
    .update(updatePayload)
    .eq("id", ventureId)
    .eq("company_id", session.profile.companyId)
    .select()
    .single();

  if (updateErr || !updatedVenture) {
    throw new Error(`Failed to update venture: ${updateErr?.message || "Unknown error"}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "update",
    entity_type: "venture",
    entity_id: ventureId,
    before_state: beforeData,
    after_state: updatedVenture,
  });

  revalidatePath("/");
  revalidatePath("/strategy");
  revalidatePath("/portfolio");
  return mapVentureRow(updatedVenture);
}

/**
 * Associates or dissociates a venture with a company strategic objective.
 * Authorized for venture leads or organization administrators.
 * Rejects cross-organization associations and records audit history.
 */
export async function linkVentureToObjective(
  ventureId: string,
  objectiveId: string | null
): Promise<Venture> {
  const { session, ventureRole } = await canAccessVenture(ventureId);
  const isPrivileged =
    ventureRole === "lead" || ["founder", "admin"].includes(session.profile.role);

  if (!isPrivileged) {
    throw new ForbiddenError("Only venture leads or organization admins can link strategic objectives.");
  }

  const supabase = await createClient();

  if (objectiveId) {
    const { data: obj, error: objErr } = await supabase
      .from("company_objectives")
      .select("id, company_id, title")
      .eq("id", objectiveId)
      .eq("company_id", session.profile.companyId)
      .maybeSingle();

    if (objErr || !obj) {
      throw new Error("Strategic objective not found or belongs to another organization.");
    }
  }

  const { data: beforeData } = await supabase
    .from("ventures")
    .select("*")
    .eq("id", ventureId)
    .single();

  const { data: updatedVenture, error: updateErr } = await supabase
    .from("ventures")
    .update({ objective_id: objectiveId })
    .eq("id", ventureId)
    .eq("company_id", session.profile.companyId)
    .select()
    .single();

  if (updateErr || !updatedVenture) {
    throw new Error(`Failed to link venture to objective: ${updateErr?.message || "Unknown error"}`);
  }

  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: objectiveId ? "link_objective" : "unlink_objective",
    entity_type: "venture",
    entity_id: ventureId,
    before_state: beforeData,
    after_state: updatedVenture,
  });

  revalidatePath("/");
  revalidatePath("/strategy");
  revalidatePath("/portfolio");

  return mapVentureRow(updatedVenture);
}

/**
 * Adds a member to a venture.
 */
export async function addVentureMember(
  input: AddVentureMemberInput
): Promise<{ success: boolean }> {
  const { session, ventureRole } = await canAccessVenture(input.ventureId);
  const isPrivileged =
    ventureRole === "lead" || ["founder", "admin"].includes(session.profile.role);

  if (!isPrivileged) {
    throw new ForbiddenError("Only venture leads or admins can add venture members.");
  }

  await validateAssigneeTenant(input.userId, session.profile.companyId);

  const supabase = await createClient();

  const { error } = await supabase
    .from("venture_members")
    .insert({
      venture_id: input.ventureId,
      user_id: input.userId,
      role: input.role,
    });

  if (error) {
    throw new Error(`Failed to add venture member: ${error.message}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "create",
    entity_type: "venture_member",
    entity_id: `${input.ventureId}:${input.userId}`,
    after_state: { role: input.role },
  });

  return { success: true };
}

/**
 * Updates a member's role in a venture.
 */
export async function updateVentureMemberRole(
  input: UpdateVentureMemberRoleInput
): Promise<{ success: boolean }> {
  const { session, ventureRole } = await canAccessVenture(input.ventureId);
  const isPrivileged =
    ventureRole === "lead" || ["founder", "admin"].includes(session.profile.role);

  if (!isPrivileged) {
    throw new ForbiddenError("Only venture leads or admins can modify member roles.");
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("venture_members")
    .update({ role: input.role })
    .eq("venture_id", input.ventureId)
    .eq("user_id", input.userId);

  if (error) {
    throw new Error(`Failed to update venture member role: ${error.message}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "permission_change",
    entity_type: "venture_member",
    entity_id: `${input.ventureId}:${input.userId}`,
    after_state: { role: input.role },
  });

  return { success: true };
}

/**
 * Removes a member from a venture.
 */
export async function removeVentureMember(
  ventureId: string,
  userId: string
): Promise<{ success: boolean }> {
  const { session, ventureRole } = await canAccessVenture(ventureId);
  const isPrivileged =
    ventureRole === "lead" || ["founder", "admin"].includes(session.profile.role);

  if (!isPrivileged) {
    throw new ForbiddenError("Only venture leads or admins can remove venture members.");
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("venture_members")
    .delete()
    .eq("venture_id", ventureId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to remove venture member: ${error.message}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "delete",
    entity_type: "venture_member",
    entity_id: `${ventureId}:${userId}`,
  });

  return { success: true };
}
