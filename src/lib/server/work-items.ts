import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  verifySession,
  canAccessProject,
  validateAssigneeTenant,
  validateWorkItemProjectMove,
  ForbiddenError,
  NotFoundError,
} from "@/lib/dal";
import { recordProjectEvent } from "@/lib/server/project-events";
import type { WorkItem, WorkItemType, WorkItemStatus, WorkItemPriority } from "@/types";

export const createWorkItemSchema = z.object({
  projectId: z.string().uuid("Invalid project ID"),
  title: z.string().trim().min(1, "Title is required").max(200, "Title is too long"),
  description: z.string().trim().max(2000).default(""),
  type: z.enum(["task", "milestone", "experiment", "deliverable", "blocker"]).default("task"),
  status: z.enum(["todo", "in_progress", "in_review", "done", "blocked", "cancelled"]).default("todo"),
  priority: z.enum(["urgent", "high", "medium", "low"]).default("medium"),
  ownerId: z.string().uuid("Invalid assignee ID").nullable().optional(),
  dueDate: z.string().datetime({ offset: true }).nullable().optional(),
  dependencyIds: z.array(z.string().uuid()).default([]),
  idempotencyKey: z.string().trim().max(128).optional(),
});

export const updateWorkItemSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200).optional(),
  description: z.string().trim().max(2000).optional(),
  type: z.enum(["task", "milestone", "experiment", "deliverable", "blocker"]).optional(),
  status: z.enum(["todo", "in_progress", "in_review", "done", "blocked", "cancelled"]).optional(),
  priority: z.enum(["urgent", "high", "medium", "low"]).optional(),
  ownerId: z.string().uuid().nullable().optional(),
  dueDate: z.string().datetime({ offset: true }).nullable().optional(),
  projectId: z.string().uuid().optional(),
  dependencyIds: z.array(z.string().uuid()).optional(),
});

export type CreateWorkItemInput = z.input<typeof createWorkItemSchema>;
export type UpdateWorkItemInput = z.input<typeof updateWorkItemSchema>;

function mapWorkItemRow(row: Record<string, unknown>, dependencies: string[] = []): WorkItem {
  return {
    id: row.id as string,
    projectId: row.project_id as string,
    type: row.type as WorkItemType,
    title: row.title as string,
    description: (row.description as string) || "",
    ownerId: (row.owner_id as string) || null,
    status: row.status as WorkItemStatus,
    priority: row.priority as WorkItemPriority,
    dueDate: (row.due_date as string) || null,
    cycleId: null,
    dependencyIds: dependencies,
    entryIds: [],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/**
 * Fetches all work items for a given project.
 */
export async function getWorkItems(projectId: string): Promise<WorkItem[]> {
  await canAccessProject(projectId);
  const supabase = await createClient();

  const { data: items, error } = await supabase
    .from("work_items")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch work items: ${error.message}`);
  }

  // Fetch dependencies for these work items
  const itemIds = (items || []).map((i) => i.id);
  const depMap: Record<string, string[]> = {};

  if (itemIds.length > 0) {
    const { data: deps } = await supabase
      .from("work_item_dependencies")
      .select("blocked_id, blocker_id")
      .in("blocked_id", itemIds);

    (deps || []).forEach((d) => {
      if (!depMap[d.blocked_id]) depMap[d.blocked_id] = [];
      depMap[d.blocked_id].push(d.blocker_id);
    });
  }

  return (items || []).map((row) => mapWorkItemRow(row, depMap[row.id] || []));
}

/**
 * Creates a work item within an authorized project.
 */
export async function createWorkItem(input: CreateWorkItemInput): Promise<WorkItem> {
  const parsed = createWorkItemSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const { session } = await canAccessProject(parsed.data.projectId, "contributor");
  const targetOwnerId = parsed.data.ownerId || session.authUserId;

  // Validate assignee tenant boundary
  await validateAssigneeTenant(targetOwnerId, session.profile.companyId);

  const supabase = await createClient();

  // 1. Transactional RPC attempt (atomic domain mutation + audit log + project_events ledger append)
  try {
    const { data: rpcData, error: rpcErr } = await supabase.rpc("create_work_item_tx", {
      p_project_id: parsed.data.projectId,
      p_title: parsed.data.title,
      p_description: parsed.data.description || "",
      p_type: parsed.data.type,
      p_priority: parsed.data.priority,
      p_owner_id: targetOwnerId,
      p_due_date: parsed.data.dueDate || null,
      p_idempotency_key: parsed.data.idempotencyKey || null,
      p_caller_id: session.authUserId,
    });

    if (!rpcErr && rpcData?.success && rpcData.work_item) {
      if (parsed.data.dependencyIds && parsed.data.dependencyIds.length > 0) {
        const depRows = parsed.data.dependencyIds.map((blockerId) => ({
          blocked_id: rpcData.work_item.id,
          blocker_id: blockerId,
        }));
        await supabase.from("work_item_dependencies").insert(depRows);
      }
      revalidatePath(`/projects/${parsed.data.projectId}`);
      return mapWorkItemRow(rpcData.work_item, parsed.data.dependencyIds || []);
    }
  } catch (rpcEx) {
    console.debug("[RPC] create_work_item_tx fallback to direct insert:", rpcEx);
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
      const { data: existingItem } = await supabase
        .from("work_items")
        .select("*")
        .eq("id", existingEvent.related_entity_id)
        .single();
      if (existingItem) {
        return mapWorkItemRow(existingItem, parsed.data.dependencyIds || []);
      }
    }
  }

  const insertPayload = {
    company_id: session.profile.companyId,
    project_id: parsed.data.projectId,
    owner_id: targetOwnerId,
    title: parsed.data.title,
    description: parsed.data.description,
    type: parsed.data.type,
    status: parsed.data.status,
    priority: parsed.data.priority,
    due_date: parsed.data.dueDate || null,
  };

  const { data: item, error } = await supabase
    .from("work_items")
    .insert(insertPayload)
    .select()
    .single();

  if (error || !item) {
    throw new Error(`Failed to create work item: ${error?.message || "Unknown error"}`);
  }

  // If dependencies specified, insert them
  if (parsed.data.dependencyIds && parsed.data.dependencyIds.length > 0) {
    const depRows = parsed.data.dependencyIds.map((blockerId) => ({
      blocked_id: item.id,
      blocker_id: blockerId,
    }));
    await supabase.from("work_item_dependencies").insert(depRows);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "create",
    entity_type: "work_item",
    entity_id: item.id,
    after_state: item,
  });

  // Unified immutable project event ledger
  try {
    await recordProjectEvent({
      projectId: parsed.data.projectId,
      companyId: session.profile.companyId,
      eventType: "task_created",
      actorType: "authenticated_user",
      actorId: session.authUserId,
      actorName: session.profile.fullName || session.profile.email,
      sourceSystem: "crab",
      relatedEntityType: "work_item",
      relatedEntityId: item.id,
      title: `Task created: ${item.title}`,
      summary: parsed.data.description ? parsed.data.description.slice(0, 150) : "Task registered in project workspace",
      structuredDetails: {
        type: item.type,
        priority: item.priority,
        status: item.status,
        ownerId: item.owner_id,
        dueDate: item.due_date,
      },
      evidenceReferences: [{
        title: item.title,
        type: "crab_task",
        id: item.id,
      }],
      idempotencyKey: parsed.data.idempotencyKey || `crab:task_created:${item.id}`,
    });
  } catch (err) {
    console.error("[EVENT LEDGER] Failed to record task_created event:", err);
  }

  revalidatePath(`/projects/${parsed.data.projectId}`);
  return mapWorkItemRow(item, parsed.data.dependencyIds || []);
}

/**
 * Updates a work item with security checks.
 */
export async function updateWorkItem(itemId: string, input: UpdateWorkItemInput): Promise<WorkItem> {
  const session = await verifySession();
  const parsed = updateWorkItemSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const supabase = await createClient();

  // Fetch current item state
  const { data: currentItem, error: fetchErr } = await supabase
    .from("work_items")
    .select("*")
    .eq("id", itemId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (fetchErr || !currentItem) {
    throw new NotFoundError("Work item not found or inaccessible.");
  }

  // Verify access to the item's project
  const { projectRole } = await canAccessProject(currentItem.project_id);
  const isItemOwner = currentItem.owner_id === session.authUserId;
  const isPrivileged = ["founder", "admin"].includes(session.profile.role) || projectRole === "owner" || projectRole === "manager";

  if (!isItemOwner && !isPrivileged && projectRole !== "contributor") {
    throw new ForbiddenError("Insufficient permissions to update this work item.");
  }

  // If attempting to move project, validate target project access
  if (parsed.data.projectId && parsed.data.projectId !== currentItem.project_id) {
    await validateWorkItemProjectMove(parsed.data.projectId);
  }

  // If updating owner, validate assignee belongs to the same tenant
  if (parsed.data.ownerId && parsed.data.ownerId !== currentItem.owner_id) {
    await validateAssigneeTenant(parsed.data.ownerId, session.profile.companyId);
  }

  // 1. Transactional RPC attempt for atomic update and event ledger recording
  if (!parsed.data.projectId || parsed.data.projectId === currentItem.project_id) {
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc("update_work_item_tx", {
        p_item_id: itemId,
        p_title: parsed.data.title ?? null,
        p_description: parsed.data.description ?? null,
        p_type: parsed.data.type ?? null,
        p_status: parsed.data.status ?? null,
        p_priority: parsed.data.priority ?? null,
        p_owner_id: parsed.data.ownerId ?? null,
        p_due_date: parsed.data.dueDate ?? null,
        p_idempotency_key: `crab:task_update:${itemId}:${Date.now()}`,
        p_caller_id: session.authUserId,
      });

      if (!rpcErr && rpcData?.success && rpcData.work_item) {
        revalidatePath(`/projects/${currentItem.project_id}`);
        return mapWorkItemRow(rpcData.work_item);
      }
    } catch (rpcEx) {
      console.debug("[RPC] update_work_item_tx fallback to direct update:", rpcEx);
    }
  }

  const updatePayload: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updatePayload.title = parsed.data.title;
  if (parsed.data.description !== undefined) updatePayload.description = parsed.data.description;
  if (parsed.data.type !== undefined) updatePayload.type = parsed.data.type;
  if (parsed.data.status !== undefined) updatePayload.status = parsed.data.status;
  if (parsed.data.priority !== undefined) updatePayload.priority = parsed.data.priority;
  if (parsed.data.ownerId !== undefined) updatePayload.owner_id = parsed.data.ownerId;
  if (parsed.data.dueDate !== undefined) updatePayload.due_date = parsed.data.dueDate;
  if (parsed.data.projectId !== undefined) updatePayload.project_id = parsed.data.projectId;

  const { data: updatedItem, error: updateErr } = await supabase
    .from("work_items")
    .update(updatePayload)
    .eq("id", itemId)
    .eq("company_id", session.profile.companyId)
    .select()
    .single();

  if (updateErr || !updatedItem) {
    throw new Error(`Failed to update work item: ${updateErr?.message || "Unknown error"}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "update",
    entity_type: "work_item",
    entity_id: itemId,
    before_state: currentItem,
    after_state: updatedItem,
  });

  // Unified immutable project event ledger
  if (parsed.data.status && parsed.data.status !== currentItem.status) {
    try {
      await recordProjectEvent({
        projectId: currentItem.project_id,
        companyId: session.profile.companyId,
        eventType: "task_status_changed",
        actorType: "authenticated_user",
        actorId: session.authUserId,
        actorName: session.profile.fullName || session.profile.email,
        sourceSystem: "crab",
        relatedEntityType: "work_item",
        relatedEntityId: itemId,
        title: `Task status changed: ${currentItem.title} -> ${parsed.data.status}`,
        summary: `Status updated from ${currentItem.status} to ${parsed.data.status}`,
        structuredDetails: {
          previousStatus: currentItem.status,
          newStatus: parsed.data.status,
        },
        evidenceReferences: [{
          title: currentItem.title,
          type: "crab_task",
          id: itemId,
        }],
        idempotencyKey: `crab:task_status:${itemId}:${Date.now()}`,
      });
    } catch (err) {
      console.error("[EVENT LEDGER] Failed to record task_status_changed event:", err);
    }
  }

  // Unified immutable project event ledger - Assignment change
  if (parsed.data.ownerId && parsed.data.ownerId !== currentItem.owner_id) {
    try {
      await recordProjectEvent({
        projectId: currentItem.project_id,
        companyId: session.profile.companyId,
        eventType: "task_assigned",
        actorType: "authenticated_user",
        actorId: session.authUserId,
        actorName: session.profile.fullName || session.profile.email,
        sourceSystem: "crab",
        relatedEntityType: "work_item",
        relatedEntityId: itemId,
        title: `Task reassigned: ${currentItem.title}`,
        summary: `Assignee changed to user ${parsed.data.ownerId}`,
        structuredDetails: {
          previousOwnerId: currentItem.owner_id,
          newOwnerId: parsed.data.ownerId,
        },
        evidenceReferences: [{
          title: currentItem.title,
          type: "crab_task",
          id: itemId,
        }],
        idempotencyKey: `crab:task_assigned:${itemId}:${Date.now()}`,
      });
    } catch (err) {
      console.error("[EVENT LEDGER] Failed to record task_assigned event:", err);
    }
  }

  revalidatePath(`/projects/${currentItem.project_id}`);
  if (parsed.data.projectId && parsed.data.projectId !== currentItem.project_id) {
    revalidatePath(`/projects/${parsed.data.projectId}`);
  }

  return mapWorkItemRow(updatedItem);
}

/**
 * Deletes a work item.
 */
export async function deleteWorkItem(itemId: string): Promise<{ success: boolean }> {
  const session = await verifySession();
  const supabase = await createClient();

  const { data: currentItem, error: fetchErr } = await supabase
    .from("work_items")
    .select("*")
    .eq("id", itemId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (fetchErr || !currentItem) {
    throw new NotFoundError("Work item not found or inaccessible.");
  }

  const { projectRole } = await canAccessProject(currentItem.project_id);
  const isItemOwner = currentItem.owner_id === session.authUserId;
  const isProjectOwner = projectRole === "owner";
  const isPrivileged = ["founder", "admin"].includes(session.profile.role);

  if (!isItemOwner && !isProjectOwner && !isPrivileged) {
    throw new ForbiddenError("Only the item owner, project owner, or workspace admin can delete this task.");
  }

  const { error: deleteErr } = await supabase
    .from("work_items")
    .delete()
    .eq("id", itemId)
    .eq("company_id", session.profile.companyId);

  if (deleteErr) {
    throw new Error(`Failed to delete work item: ${deleteErr.message}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "delete",
    entity_type: "work_item",
    entity_id: itemId,
    before_state: currentItem,
  });

  revalidatePath(`/projects/${currentItem.project_id}`);
  return { success: true };
}
