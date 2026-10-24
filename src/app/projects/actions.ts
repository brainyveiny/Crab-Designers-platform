"use server";

import { revalidatePath } from "next/cache";
import {
  createProject,
  updateProject,
  deleteProject,
  addProjectMember,
  updateProjectMemberRole,
  removeProjectMember,
  type CreateProjectInput,
  type UpdateProjectInput,
  type AddProjectMemberInput,
  type UpdateProjectMemberRoleInput,
} from "@/lib/server/projects";
import {
  createWorkItem,
  updateWorkItem,
  deleteWorkItem,
  type CreateWorkItemInput,
  type UpdateWorkItemInput,
} from "@/lib/server/work-items";
import {
  createEntry,
  updateEntry,
  approveDecision,
  deleteEntry,
  type CreateEntryInput,
  type UpdateEntryInput,
} from "@/lib/server/entries";
import type { WorkItem, WorkItemStatus, Project, Entry } from "@/types";

export type ActionResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

/**
 * Server action to create a work item.
 * Validates session, tenant boundary, input schema, creates DB record and audit log.
 */
export async function createWorkItemAction(
  input: CreateWorkItemInput
): Promise<ActionResult<WorkItem>> {
  try {
    const item = await createWorkItem(input);
    revalidatePath(`/projects/${input.projectId}`);
    return { success: true, data: item };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create work item.";
    return { success: false, error: message };
  }
}

/**
 * Server action to update a work item's status.
 */
export async function updateWorkItemStatusAction(
  itemId: string,
  projectId: string,
  status: WorkItemStatus
): Promise<ActionResult<WorkItem>> {
  try {
    const item = await updateWorkItem(itemId, { status });
    revalidatePath(`/projects/${projectId}`);
    return { success: true, data: item };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update status.";
    return { success: false, error: message };
  }
}

/**
 * Server action to update arbitrary work item fields.
 */
export async function updateWorkItemAction(
  itemId: string,
  input: UpdateWorkItemInput
): Promise<ActionResult<WorkItem>> {
  try {
    const item = await updateWorkItem(itemId, input);
    if (input.projectId) {
      revalidatePath(`/projects/${input.projectId}`);
    }
    return { success: true, data: item };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update work item.";
    return { success: false, error: message };
  }
}

/**
 * Server action to delete a work item.
 */
export async function deleteWorkItemAction(
  itemId: string,
  projectId: string
): Promise<ActionResult<boolean>> {
  try {
    await deleteWorkItem(itemId);
    revalidatePath(`/projects/${projectId}`);
    return { success: true, data: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete work item.";
    return { success: false, error: message };
  }
}

/**
 * Server action to create a project.
 */
export async function createProjectAction(
  input: CreateProjectInput
): Promise<ActionResult<Project>> {
  try {
    const project = await createProject(input);
    revalidatePath("/projects");
    return { success: true, data: project };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create project.";
    return { success: false, error: message };
  }
}

/**
 * Server action to update a project.
 */
export async function updateProjectAction(
  projectId: string,
  input: UpdateProjectInput
): Promise<ActionResult<Project>> {
  try {
    const project = await updateProject(projectId, input);
    revalidatePath("/projects");
    revalidatePath(`/projects/${projectId}`);
    return { success: true, data: project };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update project.";
    return { success: false, error: message };
  }
}

/**
 * Server action to delete a project.
 */
export async function deleteProjectAction(
  projectId: string
): Promise<ActionResult<boolean>> {
  try {
    await deleteProject(projectId);
    revalidatePath("/projects");
    return { success: true, data: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete project.";
    return { success: false, error: message };
  }
}

/**
 * Server action to create a note, update, or decision.
 */
export async function createEntryAction(
  input: CreateEntryInput
): Promise<ActionResult<Entry>> {
  try {
    const entry = await createEntry(input);
    if (input.projectId) {
      revalidatePath(`/projects/${input.projectId}`);
    }
    revalidatePath("/knowledge");
    return { success: true, data: entry };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create entry.";
    return { success: false, error: message };
  }
}

/**
 * Server action to approve or reject a decision.
 */
export async function approveDecisionAction(
  entryId: string,
  status: "approved" | "rejected",
  rationale?: string
): Promise<ActionResult<boolean>> {
  try {
    await approveDecision(entryId, status, rationale);
    revalidatePath("/knowledge");
    return { success: true, data: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update decision approval.";
    return { success: false, error: message };
  }
}

/**
 * Server action to delete an entry.
 */
export async function deleteEntryAction(
  entryId: string
): Promise<ActionResult<boolean>> {
  try {
    await deleteEntry(entryId);
    revalidatePath("/knowledge");
    return { success: true, data: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete entry.";
    return { success: false, error: message };
  }
}

/**
 * Server action to update an existing entry.
 */
export async function updateEntryAction(
  entryId: string,
  input: UpdateEntryInput
): Promise<ActionResult<Entry>> {
  try {
    const entry = await updateEntry(entryId, input);
    return { success: true, data: entry };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update entry.";
    return { success: false, error: message };
  }
}

/**
 * Server action to add a project member.
 */
export async function addProjectMemberAction(
  input: AddProjectMemberInput
): Promise<ActionResult<{ memberId: string }>> {
  try {
    const res = await addProjectMember(input);
    return { success: true, data: { memberId: res.memberId } };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to add project member.";
    return { success: false, error: message };
  }
}

/**
 * Server action to update a project member's role.
 */
export async function updateProjectMemberRoleAction(
  input: UpdateProjectMemberRoleInput
): Promise<ActionResult<boolean>> {
  try {
    await updateProjectMemberRole(input);
    return { success: true, data: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update member role.";
    return { success: false, error: message };
  }
}

/**
 * Server action to remove a project member.
 */
export async function removeProjectMemberAction(
  projectId: string,
  userId: string
): Promise<ActionResult<boolean>> {
  try {
    await removeProjectMember(projectId, userId);
    return { success: true, data: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to remove member.";
    return { success: false, error: message };
  }
}

/**
 * Server action to record a formal dispute or correction against an event in the immutable ledger.
 */
export async function disputeProjectEventAction(input: {
  projectId: string;
  targetEventId: string;
  disputeReason: string;
  suggestedCorrection?: string;
}): Promise<ActionResult<{ disputeEventId: string }>> {
  try {
    const { disputeProjectEvent } = await import("@/lib/server/project-events");
    const { disputeEvent } = await disputeProjectEvent(input);
    revalidatePath(`/projects/${input.projectId}`);
    return { success: true, data: { disputeEventId: disputeEvent.id } };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to record dispute.";
    return { success: false, error: message };
  }
}

/**
 * Server action to fetch the causal precursors and successors for an event.
 */
export async function getEventCausalChainAction(
  projectId: string,
  eventId: string
) {
  try {
    const { getEventCausalChain } = await import("@/lib/server/project-events");
    const chain = await getEventCausalChain(projectId, eventId);
    return { success: true, data: chain };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch causal chain.";
    return { success: false, error: message };
  }
}

