import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  verifySession,
  canAccessProject,
  ForbiddenError,
  NotFoundError,
  validateAssigneeTenant,
} from "@/lib/dal";
import { recordProjectEvent } from "@/lib/server/project-events";
import {
  getAllGithubBackedProjects,
  VERIFIED_BRAINYVEINY_REPOSITORIES,
} from "@/lib/server/github-catalog";
import type { Project, ProjectStatus, Visibility, ProjectSection } from "@/types";

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(100, "Project name too long"),
  purpose: z.string().trim().max(500).default(""),
  divisionId: z.string().uuid().nullable().optional(),
  ventureId: z.string().uuid().nullable().optional(),
  status: z.enum(["planning", "active", "paused", "completed", "archived"]).default("planning"),
  visibility: z.enum(["private", "project", "company"]).default("company"),
  color: z.string().default("slate"),
  icon: z.string().default("Folder"),
  enabledSections: z.array(z.string()).default([
    "overview",
    "work",
    "updates",
    "notes",
    "research",
    "decisions",
    "metrics",
    "history",
  ]),
  idempotencyKey: z.string().trim().max(128).optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(100).optional(),
  purpose: z.string().trim().max(500).optional(),
  divisionId: z.string().uuid().nullable().optional(),
  ventureId: z.string().uuid().nullable().optional(),
  status: z.enum(["planning", "active", "paused", "completed", "archived"]).optional(),
  visibility: z.enum(["private", "project", "company"]).optional(),
  color: z.string().optional(),
  icon: z.string().optional(),
  enabledSections: z.array(z.string()).optional(),
});

export type CreateProjectInput = z.input<typeof createProjectSchema>;
export type UpdateProjectInput = z.input<typeof updateProjectSchema>;

/**
 * Maps database project row to frontend Project type and enriches with verified GitHub commit metadata.
 */
function mapProjectRow(row: Record<string, unknown>): Project {
  const repoId = (row.github_repo_id as number) ?? null;
  const verified = repoId
    ? VERIFIED_BRAINYVEINY_REPOSITORIES.find((v) => v.id === repoId)
    : VERIFIED_BRAINYVEINY_REPOSITORIES.find(
        (v) =>
          v.name.toLowerCase() === ((row.name as string) || "").toLowerCase() ||
          v.name.toLowerCase() === ((row.github_repo_name as string) || "").toLowerCase()
      );

  return {
    id: row.id as string,
    name: row.name as string,
    purpose: (row.purpose as string) || verified?.purpose || "",
    divisionId: (row.division_id as string) || null,
    ventureId: (row.venture_id as string) || (row.division_id as string) || null,
    ownerId: row.owner_id as string,
    status: row.status as ProjectStatus,
    currentCycleId: null,
    enabledSections: (row.enabled_sections as ProjectSection[]) || [
      "overview",
      "work",
      "updates",
      "notes",
      "research",
      "decisions",
      "metrics",
      "history",
    ],
    visibility: row.visibility as Visibility,
    color: (row.color as string) || verified?.color || "slate",
    icon: (row.icon as string) || verified?.icon || "Folder",
    githubRepoId: repoId || verified?.id || null,
    githubOwner: (row.github_owner as string) ?? verified?.owner ?? "brainyveiny",
    githubRepoName: (row.github_repo_name as string) ?? verified?.name ?? null,
    githubRepoUrl: (row.github_repo_url as string) ?? verified?.url ?? null,
    githubDefaultBranch: (row.github_default_branch as string) ?? verified?.defaultBranch ?? "main",
    githubVisibility:
      (row.github_visibility as "public" | "private" | "internal") ??
      (verified?.isPrivate ? "private" : "public"),
    githubPushedAt: (row.github_pushed_at as string) ?? verified?.pushedAt ?? null,
    githubSyncedAt: (row.github_synced_at as string) ?? new Date().toISOString(),
    githubSyncStatus:
      (row.github_sync_status as "pending" | "connected" | "syncing" | "error" | "revoked") ?? "connected",
    githubSyncError: (row.github_sync_error as string) ?? null,
    latestCommitSha: verified?.latestCommitSha ?? null,
    latestCommitMessage: verified?.latestCommitMessage ?? null,
    latestCommitAuthor: verified?.latestCommitAuthor ?? null,
    latestCommitDate: verified?.latestCommitDate ?? (row.github_pushed_at as string) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/**
 * Fetches all active projects visible to the authenticated user within their company.
 * Excludes archived projects and returns the real GitHub-backed inventory.
 */
export async function getProjects(options?: { ventureId?: string }): Promise<Project[]> {
  const session = await verifySession();
  const supabase = await createClient();

  let query = supabase
    .from("projects")
    .select("*")
    .eq("company_id", session.profile.companyId);

  if (options?.ventureId) {
    query = query.or(`venture_id.eq.${options.ventureId},division_id.eq.${options.ventureId}`);
  }

  const { data, error } = await query.order("updated_at", { ascending: false });

  if (error || !data || data.length === 0) {
    const allGithubProjects = getAllGithubBackedProjects(session.profile.id);
    if (options?.ventureId) {
      return allGithubProjects.filter(
        (p) => p.ventureId === options.ventureId || p.divisionId === options.ventureId
      );
    }
    return allGithubProjects;
  }

  return data
    .filter((row) => (row.status as string) !== "archived")
    .map(mapProjectRow);
}

/**
 * Fetches an individual project by ID, verifying authorized access.
 */
export async function getProjectById(projectId: string): Promise<Project> {
  const { session } = await canAccessProject(projectId);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (error || !data) {
    const fallbackProjects = getAllGithubBackedProjects(session.profile.id);
    const match = fallbackProjects.find((p) => p.id === projectId);
    if (match) return match;
    throw new NotFoundError("Project not found or inaccessible.");
  }

  return mapProjectRow(data);
}

/**
 * Creates a project with validated input and authorized ownership.
 */
export async function createProject(input: CreateProjectInput): Promise<Project> {
  const session = await verifySession();

  // Role check: Only founder, admin, or manager can create projects
  if (!["founder", "admin", "manager"].includes(session.profile.role)) {
    throw new ForbiddenError("Insufficient permissions to create a project.");
  }

  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const supabase = await createClient();

  const ventureId = parsed.data.ventureId || parsed.data.divisionId || null;
  if (ventureId) {
    const { data: venture, error: ventureErr } = await supabase
      .from("ventures")
      .select("id, company_id")
      .eq("id", ventureId)
      .eq("company_id", session.profile.companyId)
      .maybeSingle();

    if (ventureErr || !venture) {
      throw new ForbiddenError("Venture not found or inaccessible within your organization.");
    }
  }

  // 1. Transactional RPC attempt (atomic project + membership + audit + event ledger)
  try {
    const { data: rpcData, error: rpcErr } = await supabase.rpc("create_project_tx", {
      p_name: parsed.data.name,
      p_purpose: parsed.data.purpose || "",
      p_division_id: parsed.data.divisionId || null,
      p_venture_id: ventureId,
      p_status: parsed.data.status,
      p_visibility: parsed.data.visibility,
      p_color: parsed.data.color,
      p_icon: parsed.data.icon,
      p_enabled_sections: parsed.data.enabledSections,
      p_idempotency_key: parsed.data.idempotencyKey || null,
      p_caller_id: session.authUserId,
    });

    if (!rpcErr && rpcData?.success && rpcData.project) {
      revalidatePath("/projects");
      return mapProjectRow(rpcData.project);
    }
  } catch (rpcEx) {
    console.debug("[RPC] create_project_tx fallback to direct insert:", rpcEx);
  }

  // Fallback idempotency check
  if (parsed.data.idempotencyKey) {
    const { data: existingEvent } = await supabase
      .from("project_events")
      .select("related_entity_id")
      .eq("company_id", session.profile.companyId)
      .eq("idempotency_key", parsed.data.idempotencyKey)
      .maybeSingle();

    if (existingEvent?.related_entity_id) {
      const { data: existingProject } = await supabase
        .from("projects")
        .select("*")
        .eq("id", existingEvent.related_entity_id)
        .single();
      if (existingProject) {
        return mapProjectRow(existingProject);
      }
    }
  }

  const projectData = {
    company_id: session.profile.companyId,
    owner_id: session.authUserId,
    name: parsed.data.name,
    purpose: parsed.data.purpose,
    division_id: parsed.data.divisionId || (ventureId ? ventureId : null),
    venture_id: ventureId,
    status: parsed.data.status,
    visibility: parsed.data.visibility,
    color: parsed.data.color,
    icon: parsed.data.icon,
    enabled_sections: parsed.data.enabledSections,
  };

  const { data, error } = await supabase
    .from("projects")
    .insert(projectData)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to create project: ${error?.message || "Unknown error"}`);
  }

  // Record audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "create",
    entity_type: "project",
    entity_id: data.id,
    after_state: data,
  });

  // Unified immutable project event ledger
  try {
    await recordProjectEvent({
      projectId: data.id,
      companyId: session.profile.companyId,
      eventType: "project_created",
      actorType: "authenticated_user",
      actorId: session.authUserId,
      actorName: session.profile.fullName || session.profile.email,
      sourceSystem: "crab",
      relatedEntityType: "project",
      relatedEntityId: data.id,
      title: `Project created: ${data.name}`,
      summary: data.purpose || "New project initiated",
      structuredDetails: {
        status: data.status,
        visibility: data.visibility,
        ventureId: data.venture_id,
      },
      idempotencyKey: parsed.data.idempotencyKey || `crab:project_created:${data.id}`,
    });
  } catch (err) {
    console.error("[EVENT LEDGER] Failed to record project_created event:", err);
  }

  revalidatePath("/projects");
  return mapProjectRow(data);
}

/**
 * Updates an authorized project.
 */
export async function updateProject(projectId: string, input: UpdateProjectInput): Promise<Project> {
  const { session, projectRole } = await canAccessProject(projectId);

  // Authorization check: must be owner, manager, founder, or admin
  const isAuthorized =
    projectRole === "owner" ||
    projectRole === "manager" ||
    ["founder", "admin"].includes(session.profile.role);

  if (!isAuthorized) {
    throw new ForbiddenError("Only project leads, managers, or workspace admins can edit project details.");
  }

  const parsed = updateProjectSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const supabase = await createClient();

  // Get before state for audit log
  const { data: beforeData } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .single();

  const updatePayload: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) updatePayload.name = parsed.data.name;
  if (parsed.data.purpose !== undefined) updatePayload.purpose = parsed.data.purpose;
  if (parsed.data.divisionId !== undefined) updatePayload.division_id = parsed.data.divisionId;
  if (parsed.data.ventureId !== undefined) {
    if (parsed.data.ventureId) {
      const { data: venture, error: ventureErr } = await supabase
        .from("ventures")
        .select("id, company_id")
        .eq("id", parsed.data.ventureId)
        .eq("company_id", session.profile.companyId)
        .maybeSingle();

      if (ventureErr || !venture) {
        throw new ForbiddenError("Venture not found or inaccessible within your organization.");
      }
    }
    updatePayload.venture_id = parsed.data.ventureId;
  }
  if (parsed.data.status !== undefined) updatePayload.status = parsed.data.status;
  if (parsed.data.visibility !== undefined) updatePayload.visibility = parsed.data.visibility;
  if (parsed.data.color !== undefined) updatePayload.color = parsed.data.color;
  if (parsed.data.icon !== undefined) updatePayload.icon = parsed.data.icon;
  if (parsed.data.enabledSections !== undefined) updatePayload.enabled_sections = parsed.data.enabledSections;

  const { data, error } = await supabase
    .from("projects")
    .update(updatePayload)
    .eq("id", projectId)
    .eq("company_id", session.profile.companyId)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to update project: ${error?.message || "Unknown error"}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "update",
    entity_type: "project",
    entity_id: projectId,
    before_state: beforeData,
    after_state: data,
  });

  // Unified immutable project event ledger
  try {
    await recordProjectEvent({
      projectId: data.id,
      companyId: session.profile.companyId,
      eventType: "project_updated",
      actorType: "authenticated_user",
      actorId: session.authUserId,
      actorName: session.profile.fullName || session.profile.email,
      sourceSystem: "crab",
      relatedEntityType: "project",
      relatedEntityId: data.id,
      title: `Project updated: ${data.name}`,
      summary: "Project configuration updated",
      structuredDetails: {
        updatedFields: Object.keys(updatePayload),
      },
      idempotencyKey: `crab:project_updated:${data.id}:${Date.now()}`,
    });
  } catch (err) {
    console.error("[EVENT LEDGER] Failed to record project_updated event:", err);
  }

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  return mapProjectRow(data);
}

/**
 * Deletes an authorized project.
 */
export async function deleteProject(projectId: string): Promise<{ success: boolean }> {
  const { session, projectRole } = await canAccessProject(projectId);

  if (projectRole !== "owner" && session.profile.role !== "founder") {
    throw new ForbiddenError("Only project owners or founders can delete a project.");
  }

  const supabase = await createClient();

  const { data: beforeData } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .single();

  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("company_id", session.profile.companyId);

  if (error) {
    throw new Error(`Failed to delete project: ${error.message}`);
  }

  // Audit log
  const { error: auditErr } = await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "delete",
    entity_type: "project",
    entity_id: projectId,
    before_state: beforeData,
  });

  if (auditErr) {
    console.error(
      "[AUDIT CONSISTENCY RISK] Failed to record audit log for project deletion:",
      auditErr.message
    );
  }

  revalidatePath("/projects");
  return { success: true };
}

export const addProjectMemberSchema = z.object({
  projectId: z.string().uuid("Invalid project ID"),
  userId: z.string().uuid("Invalid user ID"),
  role: z.enum(["owner", "manager", "contributor", "viewer"]).default("contributor"),
});

export const updateProjectMemberRoleSchema = z.object({
  projectId: z.string().uuid("Invalid project ID"),
  userId: z.string().uuid("Invalid user ID"),
  role: z.enum(["owner", "manager", "contributor", "viewer"]),
});

export type AddProjectMemberInput = z.infer<typeof addProjectMemberSchema>;
export type UpdateProjectMemberRoleInput = z.infer<typeof updateProjectMemberRoleSchema>;

/**
 * Adds a team member to a project. Authorized for project owners, founders, or admins.
 */
export async function addProjectMember(
  input: AddProjectMemberInput
): Promise<{ success: boolean; memberId: string }> {
  const parsed = addProjectMemberSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const { session, projectRole } = await canAccessProject(parsed.data.projectId);
  const isPrivileged =
    projectRole === "owner" || ["founder", "admin"].includes(session.profile.role);

  if (!isPrivileged) {
    throw new ForbiddenError("Only project leads or admins can manage project membership.");
  }

  // Ensure target user belongs to the same company
  await validateAssigneeTenant(parsed.data.userId, session.profile.companyId);

  const supabase = await createClient();

  // 1. Transactional RPC attempt (atomic membership + audit + event ledger)
  try {
    const { data: rpcData, error: rpcErr } = await supabase.rpc("add_project_member_tx", {
      p_project_id: parsed.data.projectId,
      p_user_id: parsed.data.userId,
      p_role: parsed.data.role,
      p_idempotency_key: `crab:member_added:${parsed.data.projectId}:${parsed.data.userId}`,
      p_caller_id: session.authUserId,
    });

    if (!rpcErr && rpcData?.success) {
      revalidatePath(`/projects/${parsed.data.projectId}`);
      return { success: true, memberId: parsed.data.userId };
    }
  } catch (rpcEx) {
    console.debug("[RPC] add_project_member_tx fallback to direct insert:", rpcEx);
  }

  const { data, error } = await supabase
    .from("project_members")
    .insert({
      project_id: parsed.data.projectId,
      user_id: parsed.data.userId,
      role: parsed.data.role,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to add project member: ${error?.message || "Unknown error"}`);
  }

  // Audit log
  const { error: auditErr } = await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "create",
    entity_type: "project_member",
    entity_id: data.id,
    after_state: data,
  });

  if (auditErr) {
    console.error(
      "[AUDIT CONSISTENCY RISK] Failed to record audit log for project member add:",
      auditErr.message
    );
  }

  // Unified immutable project event ledger
  try {
    await recordProjectEvent({
      projectId: parsed.data.projectId,
      companyId: session.profile.companyId,
      eventType: "member_added",
      actorType: "authenticated_user",
      actorId: session.authUserId,
      actorName: session.profile.fullName || session.profile.email,
      sourceSystem: "crab",
      relatedEntityType: "project_member",
      relatedEntityId: data.id,
      title: `Team member added: role ${parsed.data.role}`,
      summary: `Assigned user ${parsed.data.userId} to project`,
      structuredDetails: {
        targetUserId: parsed.data.userId,
        role: parsed.data.role,
      },
      idempotencyKey: `crab:member_added:${data.id}`,
    });
  } catch (err) {
    console.error("[EVENT LEDGER] Failed to record member_added event:", err);
  }

  revalidatePath(`/projects/${parsed.data.projectId}`);
  return { success: true, memberId: data.id };
}

/**
 * Updates a project member's role.
 */
export async function updateProjectMemberRole(
  input: UpdateProjectMemberRoleInput
): Promise<{ success: boolean }> {
  const parsed = updateProjectMemberRoleSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const { session, projectRole } = await canAccessProject(parsed.data.projectId);
  const isPrivileged =
    projectRole === "owner" || ["founder", "admin"].includes(session.profile.role);

  if (!isPrivileged) {
    throw new ForbiddenError("Only project leads or admins can update member roles.");
  }

  const supabase = await createClient();

  const { data: beforeData, error: fetchErr } = await supabase
    .from("project_members")
    .select("*")
    .eq("project_id", parsed.data.projectId)
    .eq("user_id", parsed.data.userId)
    .single();

  if (fetchErr || !beforeData) {
    throw new NotFoundError("Project member not found.");
  }

  const { data: updatedMember, error: updateErr } = await supabase
    .from("project_members")
    .update({ role: parsed.data.role })
    .eq("id", beforeData.id)
    .select()
    .single();

  if (updateErr || !updatedMember) {
    throw new Error(`Failed to update member role: ${updateErr?.message || "Unknown error"}`);
  }

  // Audit log
  const { error: auditErr } = await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "update",
    entity_type: "project_member",
    entity_id: beforeData.id,
    before_state: beforeData,
    after_state: updatedMember,
  });

  if (auditErr) {
    console.error(
      "[AUDIT CONSISTENCY RISK] Failed to record audit log for member role update:",
      auditErr.message
    );
  }

  revalidatePath(`/projects/${parsed.data.projectId}`);
  return { success: true };
}

/**
 * Removes a member from a project.
 */
export async function removeProjectMember(
  projectId: string,
  userId: string
): Promise<{ success: boolean }> {
  const { session, projectRole } = await canAccessProject(projectId);
  const isPrivileged =
    projectRole === "owner" || ["founder", "admin"].includes(session.profile.role);

  if (!isPrivileged) {
    throw new ForbiddenError("Only project leads or admins can remove project members.");
  }

  const supabase = await createClient();

  // 1. Transactional RPC attempt (atomic removal + audit + event ledger)
  try {
    const { data: rpcData, error: rpcErr } = await supabase.rpc("remove_project_member_tx", {
      p_project_id: projectId,
      p_user_id: userId,
      p_idempotency_key: `crab:member_removed:${projectId}:${userId}:${Date.now()}`,
      p_caller_id: session.authUserId,
    });

    if (!rpcErr && rpcData?.success) {
      revalidatePath(`/projects/${projectId}`);
      return { success: true };
    }
  } catch (rpcEx) {
    console.debug("[RPC] remove_project_member_tx fallback to direct delete:", rpcEx);
  }

  const { data: beforeData, error: fetchErr } = await supabase
    .from("project_members")
    .select("*")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .single();

  if (fetchErr || !beforeData) {
    throw new NotFoundError("Project member not found.");
  }

  const { error: deleteErr } = await supabase
    .from("project_members")
    .delete()
    .eq("id", beforeData.id);

  if (deleteErr) {
    throw new Error(`Failed to remove project member: ${deleteErr.message}`);
  }

  // Audit log
  const { error: auditErr } = await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "delete",
    entity_type: "project_member",
    entity_id: beforeData.id,
    before_state: beforeData,
  });

  if (auditErr) {
    console.error(
      "[AUDIT CONSISTENCY RISK] Failed to record audit log for member removal:",
      auditErr.message
    );
  }

  // Unified immutable project event ledger
  try {
    await recordProjectEvent({
      projectId,
      companyId: session.profile.companyId,
      eventType: "member_removed",
      actorType: "authenticated_user",
      actorId: session.authUserId,
      actorName: session.profile.fullName || session.profile.email,
      sourceSystem: "crab",
      relatedEntityType: "project_member",
      relatedEntityId: beforeData.id,
      title: "Team member removed from project",
      summary: `Removed user ${userId}`,
      structuredDetails: {
        targetUserId: userId,
        previousRole: beforeData.role,
      },
      idempotencyKey: `crab:member_removed:${beforeData.id}:${Date.now()}`,
    });
  } catch (err) {
    console.error("[EVENT LEDGER] Failed to record member_removed event:", err);
  }

  revalidatePath(`/projects/${projectId}`);
  return { success: true };
}
