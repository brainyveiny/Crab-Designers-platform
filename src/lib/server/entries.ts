import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  verifySession,
  canAccessProject,
  canViewEntry,
  canApproveDecision,
  NotFoundError,
} from "@/lib/dal";
import { recordProjectEvent } from "@/lib/server/project-events";
import type { Entry, EntryType, Visibility, ProjectEventType } from "@/types";

export const createEntrySchema = z.object({
  projectId: z.string().uuid("Invalid project ID").nullable().optional(),
  type: z.enum(["note", "update", "research", "decision", "meeting", "change"]),
  title: z.string().trim().min(1, "Title is required").max(200),
  content: z.string().default(""),
  visibility: z.enum(["private", "project", "company"]).default("private"),
  // Decision specific fields
  reversibility: z.enum(["type_1", "type_2"]).optional(),
});

export const updateEntrySchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200).optional(),
  content: z.string().optional(),
  visibility: z.enum(["private", "project", "company"]).optional(),
});

export type CreateEntryInput = z.infer<typeof createEntrySchema>;
export type UpdateEntryInput = z.infer<typeof updateEntrySchema>;

function mapEntryRow(row: Record<string, unknown>): Entry {
  return {
    id: row.id as string,
    projectId: (row.project_id as string) || null,
    authorId: row.author_id as string,
    type: row.type as EntryType,
    title: row.title as string,
    content: (row.content as string) || "",
    visibility: row.visibility as Visibility,
    publishedAt: (row.published_at as string) || null,
    relatedWorkItemIds: [],
    versionCount: (row.version_count as number) || 1,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/**
 * Fetches entries accessible to the authenticated user.
 * Strictly respects private-entry isolation: private entries not authored by caller are never returned.
 */
export async function getEntries(projectId?: string): Promise<Entry[]> {
  const session = await verifySession();
  const supabase = await createClient();

  let query = supabase
    .from("entries")
    .select("*")
    .eq("company_id", session.profile.companyId)
    .order("created_at", { ascending: false });

  if (projectId) {
    await canAccessProject(projectId);
    query = query.eq("project_id", projectId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch entries: ${error.message}`);
  }

  // Filter out any private notes not authored by the current user (defense in depth on top of RLS)
  const accessible = (data || []).filter(
    (row) => row.visibility !== "private" || row.author_id === session.authUserId
  );

  return accessible.map(mapEntryRow);
}

/**
 * Creates an entry with strict author attribution.
 */
export async function createEntry(input: CreateEntryInput): Promise<Entry> {
  const session = await verifySession();
  const parsed = createEntrySchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  if (parsed.data.projectId) {
    await canAccessProject(parsed.data.projectId);
  }

  const supabase = await createClient();
  const entryPayload = {
    company_id: session.profile.companyId,
    project_id: parsed.data.projectId || null,
    author_id: session.authUserId,
    type: parsed.data.type,
    title: parsed.data.title,
    content: parsed.data.content,
    visibility: parsed.data.visibility,
    published_at: parsed.data.visibility !== "private" ? new Date().toISOString() : null,
  };

  const { data: entry, error: entryErr } = await supabase
    .from("entries")
    .insert(entryPayload)
    .select()
    .single();

  if (entryErr || !entry) {
    throw new Error(`Failed to create entry: ${entryErr?.message || "Unknown error"}`);
  }

  // If this entry is a decision, insert into decisions table
  if (parsed.data.type === "decision") {
    const { error: decErr } = await supabase.from("decisions").insert({
      entry_id: entry.id,
      reversibility: parsed.data.reversibility || "type_2",
      status: "proposed",
    });

    if (decErr) {
      throw new Error(`Failed to create decision record: ${decErr.message}`);
    }
  }

  // Record audit log with private content redaction
  const auditAfterState =
    parsed.data.visibility === "private"
      ? {
          ...entry,
          content: "[REDACTED_PRIVATE_CONTENT]",
        }
      : entry;

  const { error: auditErr } = await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "create",
    entity_type: "entry",
    entity_id: entry.id,
    after_state: auditAfterState,
  });

  if (auditErr) {
    console.error(
      "[AUDIT CONSISTENCY RISK] Failed to record audit log for entry creation:",
      auditErr.message
    );
  }

  // Unified immutable project event ledger
  if (parsed.data.projectId) {
    try {
      const isDecision = parsed.data.type === "decision";
      const eventType: ProjectEventType = isDecision ? "decision_proposed" : "requirement_created";
      await recordProjectEvent({
        projectId: parsed.data.projectId,
        companyId: session.profile.companyId,
        eventType,
        actorType: "authenticated_user",
        actorId: session.authUserId,
        actorName: session.profile.fullName || session.profile.email,
        sourceSystem: "crab",
        relatedEntityType: "entry",
        relatedEntityId: entry.id,
        title: `${isDecision ? "Decision proposed" : "Document created"}: ${entry.title}`,
        summary: parsed.data.content ? parsed.data.content.slice(0, 150) : "",
        structuredDetails: {
          entryType: entry.type,
          visibility: entry.visibility,
          reversibility: parsed.data.reversibility || null,
        },
        evidenceReferences: [{
          title: entry.title,
          type: isDecision ? "crab_decision" : "crab_task",
          id: entry.id,
        }],
        idempotencyKey: `crab:entry_created:${entry.id}`,
      });
    } catch (err) {
      console.error("[EVENT LEDGER] Failed to record entry project event:", err);
    }
  }

  if (parsed.data.projectId) {
    revalidatePath(`/projects/${parsed.data.projectId}`);
  }
  revalidatePath("/knowledge");

  return mapEntryRow(entry);
}

/**
 * Updates an entry. Strictly authorized for the original author.
 */
export async function updateEntry(
  entryId: string,
  input: UpdateEntryInput
): Promise<Entry> {
  const { session, entry } = await canViewEntry(entryId);

  if (entry.authorId !== session.authUserId) {
    throw new Error("Only the original author can edit this entry.");
  }

  const parsed = updateEntrySchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      `Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`
    );
  }

  const supabase = await createClient();

  const { data: beforeData } = await supabase
    .from("entries")
    .select("*")
    .eq("id", entryId)
    .single();

  const updatePayload: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updatePayload.title = parsed.data.title;
  if (parsed.data.content !== undefined) updatePayload.content = parsed.data.content;
  if (parsed.data.visibility !== undefined) {
    updatePayload.visibility = parsed.data.visibility;
    if (parsed.data.visibility !== "private" && !beforeData?.published_at) {
      updatePayload.published_at = new Date().toISOString();
    }
  }

  const { data: updatedEntry, error: updateErr } = await supabase
    .from("entries")
    .update(updatePayload)
    .eq("id", entryId)
    .eq("author_id", session.authUserId)
    .select()
    .single();

  if (updateErr || !updatedEntry) {
    throw new Error(`Failed to update entry: ${updateErr?.message || "Unknown error"}`);
  }

  // Redact private note content from audit logs
  const isPrivate =
    beforeData?.visibility === "private" || updatedEntry.visibility === "private";

  const auditBeforeState =
    isPrivate && beforeData
      ? { ...beforeData, content: "[REDACTED_PRIVATE_CONTENT]" }
      : beforeData;

  const auditAfterState = isPrivate
    ? { ...updatedEntry, content: "[REDACTED_PRIVATE_CONTENT]" }
    : updatedEntry;

  const { error: auditErr } = await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "update",
    entity_type: "entry",
    entity_id: entryId,
    before_state: auditBeforeState,
    after_state: auditAfterState,
  });

  if (auditErr) {
    console.error(
      "[AUDIT CONSISTENCY RISK] Failed to record audit log for entry update:",
      auditErr.message
    );
  }

  // Unified immutable project event ledger
  if (updatedEntry.project_id) {
    try {
      const isDecision = updatedEntry.type === "decision";
      const eventType: ProjectEventType = isDecision ? "decision_revised" : "requirement_changed";
      await recordProjectEvent({
        projectId: updatedEntry.project_id,
        companyId: session.profile.companyId,
        eventType,
        actorType: "authenticated_user",
        actorId: session.authUserId,
        actorName: session.profile.fullName || session.profile.email,
        sourceSystem: "crab",
        relatedEntityType: "entry",
        relatedEntityId: entryId,
        title: `${isDecision ? "Decision revised" : "Requirement updated"}: ${updatedEntry.title}`,
        summary: updatedEntry.content ? updatedEntry.content.slice(0, 150) : "Document or requirement revised",
        structuredDetails: {
          entryType: updatedEntry.type,
          versionCount: updatedEntry.version_count,
        },
        evidenceReferences: [{
          title: updatedEntry.title,
          type: isDecision ? "crab_decision" : "crab_task",
          id: entryId,
        }],
        idempotencyKey: `crab:entry_updated:${entryId}:${Date.now()}`,
      });
    } catch (err) {
      console.error("[EVENT LEDGER] Failed to record entry update project event:", err);
    }
  }

  if (updatedEntry.project_id) {
    revalidatePath(`/projects/${updatedEntry.project_id}`);
  }
  revalidatePath("/knowledge");

  return mapEntryRow(updatedEntry);
}

/**
 * Approves or rejects a decision. Authorized strictly for founders, admins, or parent project owners.
 */
export async function approveDecision(
  entryId: string,
  status: "approved" | "rejected",
  rationale?: string
): Promise<{ success: boolean }> {
  const { session } = await canApproveDecision(entryId);
  const supabase = await createClient();

  // 1. Transactional RPC attempt (atomic decision update + audit log + project_events + causal edge)
  try {
    const { data: rpcData, error: rpcErr } = await supabase.rpc("approve_decision_tx", {
      p_entry_id: entryId,
      p_status: status,
      p_rationale: rationale || null,
      p_idempotency_key: `crab:decision_status:${entryId}:${Date.now()}`,
      p_caller_id: session.authUserId,
    });

    if (!rpcErr && rpcData?.success) {
      revalidatePath("/knowledge");
      return { success: true };
    }
  } catch (rpcEx) {
    console.debug("[RPC] approve_decision_tx fallback to direct update:", rpcEx);
  }

  const { data: beforeData, error: fetchErr } = await supabase
    .from("decisions")
    .select("*")
    .eq("entry_id", entryId)
    .single();

  if (fetchErr || !beforeData) {
    throw new NotFoundError("Decision not found.");
  }

  const { data: updatedDecision, error: updateErr } = await supabase
    .from("decisions")
    .update({
      status,
      approver_id: session.authUserId,
      decided_at: new Date().toISOString(),
      rationale: rationale || null,
    })
    .eq("entry_id", entryId)
    .select()
    .single();

  if (updateErr) {
    throw new Error(`Failed to update decision: ${updateErr.message}`);
  }

  // Audit log
  const { error: auditErr } = await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "status_change",
    entity_type: "decision",
    entity_id: entryId,
    before_state: beforeData,
    after_state: updatedDecision,
  });

  if (auditErr) {
    console.error(
      "[AUDIT CONSISTENCY RISK] Failed to record audit log for decision approval:",
      auditErr.message
    );
  }

  // Unified immutable project event ledger
  try {
    const { data: entryRec } = await supabase
      .from("entries")
      .select("id, project_id, title")
      .eq("id", entryId)
      .maybeSingle();

    if (entryRec?.project_id) {
      const eventType: ProjectEventType = status === "approved" ? "decision_approved" : "decision_reversed";
      await recordProjectEvent({
        projectId: entryRec.project_id,
        companyId: session.profile.companyId,
        eventType,
        actorType: "authenticated_user",
        actorId: session.authUserId,
        actorName: session.profile.fullName || session.profile.email,
        sourceSystem: "crab",
        relatedEntityType: "decision",
        relatedEntityId: entryId,
        title: `Decision ${status}: ${entryRec.title}`,
        summary: rationale || `Decision status changed to ${status}`,
        structuredDetails: {
          status,
          rationale: rationale || null,
          decidedAt: new Date().toISOString(),
        },
        evidenceReferences: [{
          title: entryRec.title,
          type: "crab_decision",
          id: entryId,
        }],
        idempotencyKey: `crab:decision_status:${entryId}:${Date.now()}`,
      });
      revalidatePath(`/projects/${entryRec.project_id}`);
    }
  } catch (err) {
    console.error("[EVENT LEDGER] Failed to record decision event:", err);
  }

  revalidatePath("/knowledge");
  return { success: true };
}

/**
 * Deletes an entry. Strictly author only.
 */
export async function deleteEntry(entryId: string): Promise<{ success: boolean }> {
  const { session, entry } = await canViewEntry(entryId);

  if (entry.authorId !== session.authUserId) {
    throw new Error("Only the original author can delete this entry.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("entries")
    .delete()
    .eq("id", entryId)
    .eq("author_id", session.authUserId);

  if (error) {
    throw new Error(`Failed to delete entry: ${error.message}`);
  }

  // Audit log
  const { error: auditErr } = await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "delete",
    entity_type: "entry",
    entity_id: entryId,
  });

  if (auditErr) {
    console.error(
      "[AUDIT CONSISTENCY RISK] Failed to record audit log for entry deletion:",
      auditErr.message
    );
  }

  revalidatePath("/knowledge");
  return { success: true };
}
