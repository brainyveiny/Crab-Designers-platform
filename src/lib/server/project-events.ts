import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import * as dal from "@/lib/dal";
import type {
  ProjectEvent,
  ProjectEventEdge,
  ProjectWorkflowGraph,
  ProjectEventFilter,
  ProjectEventType,
  EventActorType,
  EventSourceSystem,
  EventRelationshipType,
  EventRelationshipConfidence,
  ProjectEventEvidence,
} from "@/types";

// ─── Input Validation Schemas ──────────────────────────────────────────

export const recordProjectEventSchema = z.object({
  projectId: z.string().min(1, "Invalid project ID"),
  companyId: z.string().min(1, "Invalid company ID").optional(),
  eventType: z.string().min(1, "Event type is required"),
  actorType: z.enum(["authenticated_user", "github_identity", "integration", "system"]),
  actorId: z.string().nullable().optional(),
  actorName: z.string().min(1, "Actor name is required"),
  occurredAt: z.string().datetime({ offset: true }).default(() => new Date().toISOString()),
  sourceSystem: z.enum(["crab", "github", "system"]).default("crab"),
  externalEventId: z.string().nullable().optional(),
  relatedEntityType: z.string().nullable().optional(),
  relatedEntityId: z.string().nullable().optional(),
  correlationId: z.string().min(1).nullable().optional(),
  title: z.string().trim().min(1, "Title is required").max(300),
  summary: z.string().trim().default(""),
  structuredDetails: z.record(z.string(), z.unknown()).default({}),
  evidenceReferences: z.array(z.object({
    title: z.string(),
    url: z.string().optional(),
    type: z.enum(["github_commit", "github_pr", "github_issue", "github_action", "crab_task", "crab_decision", "crab_submission"]),
    id: z.string().optional(),
  })).default([]),
  idempotencyKey: z.string().nullable().optional(),
});

export type RecordProjectEventInput = z.input<typeof recordProjectEventSchema>;

export const linkProjectEventsSchema = z.object({
  projectId: z.string().min(1, "Invalid project ID"),
  sourceEventId: z.string().min(1, "Invalid source event ID"),
  targetEventId: z.string().min(1, "Invalid target event ID"),
  relationshipType: z.enum([
    "caused_by",
    "responds_to",
    "implements",
    "verifies",
    "supersedes",
    "blocks",
    "unblocks",
    "references",
    "approves",
    "rejects",
    "resolves",
    "disputes",
  ]),
  confidence: z.enum(["confirmed_external", "confirmed_native", "manual", "inferred"]).default("confirmed_native"),
  rationale: z.string().trim().nullable().optional(),
});

export type LinkProjectEventsInput = z.input<typeof linkProjectEventsSchema>;

// ─── Row Mappers ───────────────────────────────────────────────────────

function mapProjectEventRow(row: Record<string, unknown>): ProjectEvent {
  return {
    id: row.id as string,
    companyId: row.company_id as string,
    projectId: row.project_id as string,
    eventType: row.event_type as ProjectEventType,
    schemaVersion: (row.schema_version as number) || 1,
    actorType: row.actor_type as EventActorType,
    actorId: (row.actor_id as string) || null,
    actorName: row.actor_name as string,
    occurredAt: row.occurred_at as string,
    recordedAt: row.recorded_at as string,
    sourceSystem: row.source_system as EventSourceSystem,
    externalEventId: (row.external_event_id as string) || null,
    relatedEntityType: (row.related_entity_type as string) || null,
    relatedEntityId: (row.related_entity_id as string) || null,
    correlationId: (row.correlation_id as string) || null,
    title: row.title as string,
    summary: (row.summary as string) || "",
    structuredDetails: (row.structured_details as Record<string, unknown>) || {},
    evidenceReferences: (row.evidence_references as ProjectEventEvidence[]) || [],
    idempotencyKey: (row.idempotency_key as string) || null,
    createdAt: row.created_at as string,
  };
}

function mapProjectEventEdgeRow(row: Record<string, unknown>): ProjectEventEdge {
  return {
    id: row.id as string,
    companyId: row.company_id as string,
    projectId: row.project_id as string,
    sourceEventId: row.source_event_id as string,
    targetEventId: row.target_event_id as string,
    relationshipType: row.relationship_type as EventRelationshipType,
    confidence: row.confidence as EventRelationshipConfidence,
    rationale: (row.rationale as string) || null,
    createdAt: row.created_at as string,
  };
}

// ─── Core Ledger Operations ────────────────────────────────────────────

/**
 * Appends an immutable event to the unified project event ledger.
 * Validates tenant boundaries and enforces idempotency via stable idempotency keys.
 */
export async function recordProjectEvent(input: RecordProjectEventInput): Promise<ProjectEvent> {
  const validated = recordProjectEventSchema.parse(input);
  const supabase = createAdminClient();

  // If companyId is not provided, resolve from session or project
  let targetCompanyId = validated.companyId;
  if (!targetCompanyId) {
    try {
      const session = await dal.verifySession();
      targetCompanyId = session.profile.companyId;
    } catch {
      // In webhook or system context, resolve company from project record
      const { data: proj } = await supabase
        .from("projects")
        .select("company_id")
        .eq("id", validated.projectId)
        .single();
      if (!proj) {
        throw new Error("Cannot resolve target project for event recording.");
      }
      targetCompanyId = proj.company_id;
    }
  }

  // 1. Server-Authoritative Time & Backdating Validation
  const now = new Date();
  const serverTime = now.getTime();
  const maxClockSkewMs = 5 * 60 * 1000; // 5 minutes tolerance for client-server clock skew

  const eventTime = new Date(validated.occurredAt).getTime();
  const isScheduled =
    validated.structuredDetails?.isScheduled === true ||
    validated.eventType.startsWith("scheduled_");

  if (validated.sourceSystem === "crab" || validated.actorType === "authenticated_user") {
    // Prohibit backdating user-created Crab events
    if (eventTime < serverTime - maxClockSkewMs) {
      throw new Error("Backdating rejected: Crab events cannot be backdated. Event occurrence must reflect current server time.");
    }
    // Prohibit future-dating unless explicitly marked as a scheduled action
    if (!isScheduled && eventTime > serverTime + maxClockSkewMs) {
      throw new Error("Future-dating rejected: Crab events cannot occur in the future unless explicitly scheduled.");
    }
  }

  // 2. Idempotency Check
  if (validated.idempotencyKey) {
    const { data: existing } = await supabase
      .from("project_events")
      .select("*")
      .eq("company_id", targetCompanyId)
      .eq("idempotency_key", validated.idempotencyKey)
      .maybeSingle();

    if (existing) {
      return mapProjectEventRow(existing);
    }
  }

  // 3. Insert into immutable ledger (recorded_at is server-authoritative)
  const { data: inserted, error } = await supabase
    .from("project_events")
    .insert({
      company_id: targetCompanyId,
      project_id: validated.projectId,
      event_type: validated.eventType,
      actor_type: validated.actorType,
      actor_id: validated.actorId || null,
      actor_name: validated.actorName,
      occurred_at: validated.occurredAt,
      source_system: validated.sourceSystem,
      external_event_id: validated.externalEventId || null,
      related_entity_type: validated.relatedEntityType || null,
      related_entity_id: validated.relatedEntityId || null,
      correlation_id: validated.correlationId || null,
      title: validated.title,
      summary: validated.summary,
      structured_details: validated.structuredDetails,
      evidence_references: validated.evidenceReferences,
      idempotency_key: validated.idempotencyKey || null,
    })
    .select()
    .single();

  if (error || !inserted) {
    // Concurrent duplicate delivery handling
    if (error?.code === "23505" && validated.idempotencyKey) {
      const { data: retryExisting } = await supabase
        .from("project_events")
        .select("*")
        .eq("company_id", targetCompanyId)
        .eq("idempotency_key", validated.idempotencyKey)
        .single();
      if (retryExisting) return mapProjectEventRow(retryExisting);
    }
    throw new Error(`Failed to append project event: ${error?.message || "Unknown error"}`);
  }

  revalidatePath(`/projects/${validated.projectId}`);
  return mapProjectEventRow(inserted);
}

/**
 * Creates a directional causal or relational edge between two project events.
 * Example: commitEvent implements taskEvent, or decisionReversal supersedes decisionApproved.
 */
export async function linkProjectEvents(input: LinkProjectEventsInput): Promise<ProjectEventEdge> {
  const validated = linkProjectEventsSchema.parse(input);
  const supabase = createAdminClient();

  if (validated.sourceEventId === validated.targetEventId) {
    throw new Error("Self-referential causal edges are forbidden.");
  }

  // Validate that source and target events exist within the project
  const { data: events, error: fetchErr } = await supabase
    .from("project_events")
    .select("id, company_id, project_id")
    .in("id", [validated.sourceEventId, validated.targetEventId]);

  if (fetchErr || !events || events.length !== 2) {
    throw new Error("Both source and target events must exist within the project to establish a link.");
  }

  const companyId = events[0].company_id;
  if (events[0].project_id !== validated.projectId || events[1].project_id !== validated.projectId) {
    throw new Error("Cross-project event linking is forbidden.");
  }

  // Detect direct cycle: check if an edge in the reverse direction already exists
  const directionalRelationships = ["caused_by", "implements", "verifies", "supersedes", "blocks", "disputes", "resolves"];
  if (directionalRelationships.includes(validated.relationshipType)) {
    const { data: reverseEdge } = await supabase
      .from("project_event_edges")
      .select("id")
      .eq("source_event_id", validated.targetEventId)
      .eq("target_event_id", validated.sourceEventId)
      .eq("relationship_type", validated.relationshipType)
      .maybeSingle();

    if (reverseEdge) {
      throw new Error(`Direct causal cycle detected: an edge with relationship '${validated.relationshipType}' already exists in the reverse direction.`);
    }
  }

  const { data: edge, error: edgeErr } = await supabase
    .from("project_event_edges")
    .insert({
      company_id: companyId,
      project_id: validated.projectId,
      source_event_id: validated.sourceEventId,
      target_event_id: validated.targetEventId,
      relationship_type: validated.relationshipType,
      confidence: validated.confidence,
      rationale: validated.rationale || null,
    })
    .select()
    .single();

  if (edgeErr || !edge) {
    if (edgeErr?.code === "23505") {
      // Edge already exists
      const { data: existing } = await supabase
        .from("project_event_edges")
        .select("*")
        .eq("source_event_id", validated.sourceEventId)
        .eq("target_event_id", validated.targetEventId)
        .eq("relationship_type", validated.relationshipType)
        .single();
      if (existing) return mapProjectEventEdgeRow(existing);
    }
    throw new Error(`Failed to create event edge: ${edgeErr?.message || "Unknown error"}`);
  }

  return mapProjectEventEdgeRow(edge);
}

/**
 * Progressive chronological timeline retrieval with filtering capabilities.
 */
export async function getProjectEventTimeline(
  projectId: string,
  filter?: ProjectEventFilter
): Promise<{ events: ProjectEvent[]; totalCount: number }> {
  await dal.canAccessProject(projectId);
  const session = await dal.verifySession();
  const supabase = await createClient();

  let query = supabase
    .from("project_events")
    .select("*", { count: "exact" })
    .eq("project_id", projectId)
    .eq("company_id", session.profile.companyId)
    .order("occurred_at", { ascending: false });

  if (filter?.sourceSystem && filter.sourceSystem !== "all") {
    query = query.eq("source_system", filter.sourceSystem);
  }
  if (filter?.actor) {
    query = query.ilike("actor_name", `%${filter.actor}%`);
  }
  if (filter?.eventType) {
    query = query.eq("event_type", filter.eventType);
  }
  if (filter?.search) {
    query = query.or(`title.ilike.%${filter.search}%,summary.ilike.%${filter.search}%`);
  }
  if (filter?.startDate) {
    query = query.gte("occurred_at", filter.startDate);
  }
  if (filter?.endDate) {
    query = query.lte("occurred_at", filter.endDate);
  }

  const limit = Math.min(filter?.limit || 50, 100);
  const offset = filter?.offset || 0;
  query = query.range(offset, offset + limit - 1);

  const { data, count, error } = await query;
  if (error || !data) {
    return { events: [], totalCount: 0 };
  }

  return {
    events: data.map(mapProjectEventRow),
    totalCount: count || data.length,
  };
}

/**
 * Retrieves the connected workflow graph (nodes and directed causal edges) for a project.
 */
export async function getProjectWorkflowGraph(
  projectId: string,
  filter?: ProjectEventFilter
): Promise<ProjectWorkflowGraph> {
  await dal.canAccessProject(projectId);
  const session = await dal.verifySession();
  const supabase = await createClient();

  // 1. Fetch recent events up to window limit (default 100)
  const { events, totalCount } = await getProjectEventTimeline(projectId, {
    ...filter,
    limit: filter?.limit || 100,
  });

  if (events.length === 0) {
    return {
      nodes: [],
      edges: [],
      totalEventCount: 0,
      sources: { crab: 0, github: 0 },
    };
  }

  const eventIds = events.map((e) => e.id);

  // 2. Fetch edges connecting these events
  const { data: edgeRows } = await supabase
    .from("project_event_edges")
    .select("*")
    .eq("project_id", projectId)
    .eq("company_id", session.profile.companyId)
    .or(`source_event_id.in.(${eventIds.join(",")}),target_event_id.in.(${eventIds.join(",")})`);

  let crabCount = 0;
  let githubCount = 0;
  events.forEach((e) => {
    if (e.sourceSystem === "github") githubCount++;
    else crabCount++;
  });

  return {
    nodes: events,
    edges: (edgeRows || []).map(mapProjectEventEdgeRow),
    totalEventCount: totalCount,
    sources: {
      crab: crabCount,
      github: githubCount,
    },
  };
}

/**
 * Traces causal precursors (events before that caused/motivated this event)
 * and causal successors (events after that resulted from this event).
 */
export async function getEventCausalChain(
  projectId: string,
  eventId: string
): Promise<{ precursors: ProjectEvent[]; successors: ProjectEvent[] }> {
  await dal.canAccessProject(projectId);
  const session = await dal.verifySession();
  const supabase = await createClient();

  // Find incoming and outgoing edges for this event
  const { data: sourceEdges } = await supabase
    .from("project_event_edges")
    .select("source_event_id, target_event_id, relationship_type")
    .eq("source_event_id", eventId)
    .eq("company_id", session.profile.companyId);

  const { data: targetEdges } = await supabase
    .from("project_event_edges")
    .select("source_event_id, target_event_id, relationship_type")
    .eq("target_event_id", eventId)
    .eq("company_id", session.profile.companyId);

  // Backward relationships where the source is the newer event referencing an older antecedent/target
  const backwardRels = new Set([
    "implements",
    "approves",
    "rejects",
    "supersedes",
    "disputes",
    "resolves",
    "verifies",
    "responds_to",
  ]);

  const pIds = new Set<string>();
  const sIds = new Set<string>();

  for (const edge of sourceEdges || []) {
    if (edge.relationship_type && backwardRels.has(edge.relationship_type)) {
      if (edge.target_event_id) pIds.add(edge.target_event_id);
    } else {
      if (edge.target_event_id) sIds.add(edge.target_event_id);
    }
  }

  for (const edge of targetEdges || []) {
    if (edge.relationship_type && backwardRels.has(edge.relationship_type)) {
      if (edge.source_event_id) sIds.add(edge.source_event_id);
    } else {
      if (edge.source_event_id) pIds.add(edge.source_event_id);
    }
  }

  const precursorIds = Array.from(pIds);
  const successorIds = Array.from(sIds);

  let precursors: ProjectEvent[] = [];
  let successors: ProjectEvent[] = [];

  if (precursorIds.length > 0) {
    const { data: pRows } = await supabase
      .from("project_events")
      .select("*")
      .in("id", precursorIds)
      .eq("company_id", session.profile.companyId);
    precursors = (pRows || []).map(mapProjectEventRow);
  }

  if (successorIds.length > 0) {
    const { data: sRows } = await supabase
      .from("project_events")
      .select("*")
      .in("id", successorIds)
      .eq("company_id", session.profile.companyId);
    successors = (sRows || []).map(mapProjectEventRow);
  }

  return { precursors, successors };
}

/**
 * Records a formal dispute or correction against an existing event.
 * Enforces the strict Immutability Guarantee: never deletes or overwrites the original event.
 */
export async function disputeProjectEvent(input: {
  projectId: string;
  targetEventId: string;
  disputeReason: string;
  suggestedCorrection?: string;
}): Promise<{ disputeEvent: ProjectEvent; edge: ProjectEventEdge }> {
  const session = await dal.verifySession();
  const supabase = createAdminClient();

  // Fetch target event
  const { data: targetEvent, error } = await supabase
    .from("project_events")
    .select("*")
    .eq("id", input.targetEventId)
    .eq("project_id", input.projectId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (error || !targetEvent) {
    throw new Error("Target event not found in project.");
  }

  // Attempt atomic transaction via record_dispute_tx
  try {
    const { data: rpcRes, error: rpcErr } = await supabase.rpc("record_dispute_tx", {
      p_project_id: input.projectId,
      p_target_event_id: input.targetEventId,
      p_dispute_reason: input.disputeReason,
      p_suggested_correction: input.suggestedCorrection || null,
      p_idempotency_key: `crab:dispute:${input.projectId}:${input.targetEventId}`,
      p_caller_id: session.authUserId,
    });

    if (!rpcErr && rpcRes?.success) {
      const { data: disputeEventRow } = await supabase
        .from("project_events")
        .select("*")
        .eq("id", rpcRes.event_id)
        .single();
      const { data: edgeRow } = await supabase
        .from("project_event_edges")
        .select("*")
        .eq("id", rpcRes.edge_id)
        .single();

      if (disputeEventRow && edgeRow) {
        revalidatePath(`/projects/${input.projectId}`);
        return {
          disputeEvent: mapProjectEventRow(disputeEventRow),
          edge: mapProjectEventEdgeRow(edgeRow),
        };
      }
    }
  } catch (err) {
    console.warn("[RPC] record_dispute_tx fallback to multi-step:", err);
  }

  // Fallback to two-step persistence if RPC unavailable in environment
  // 1. Create a new event of type 'dispute_recorded'
  const disputeEvent = await recordProjectEvent({
    projectId: input.projectId,
    companyId: session.profile.companyId,
    eventType: "dispute_recorded",
    actorType: "authenticated_user",
    actorId: session.authUserId,
    actorName: session.profile.fullName || session.email,
    title: `Dispute Filed on Event: ${targetEvent.title}`,
    summary: input.disputeReason,
    sourceSystem: "crab",
    relatedEntityType: targetEvent.related_entity_type,
    relatedEntityId: targetEvent.related_entity_id,
    structuredDetails: {
      disputedEventId: targetEvent.id,
      disputeReason: input.disputeReason,
      suggestedCorrection: input.suggestedCorrection || null,
      disputedEventTitle: targetEvent.title,
    },
    evidenceReferences: [
      {
        title: `Target Event: ${targetEvent.title}`,
        type: "crab_task",
        id: targetEvent.id,
      },
    ],
  });

  // 2. Link with 'disputes' relationship
  const edge = await linkProjectEvents({
    projectId: input.projectId,
    sourceEventId: disputeEvent.id,
    targetEventId: targetEvent.id,
    relationshipType: "disputes",
    confidence: "confirmed_native",
    rationale: input.disputeReason,
  });

  revalidatePath(`/projects/${input.projectId}`);
  return { disputeEvent, edge };
}

/**
 * Appends an immutable correction event that supersedes a historical record without mutating it.
 */
export async function recordEventCorrection(input: {
  projectId: string;
  targetEventId: string;
  correctionTitle: string;
  correctionSummary: string;
  correctedDetails?: Record<string, unknown>;
}): Promise<{ correctionEvent: ProjectEvent; edge: ProjectEventEdge }> {
  await dal.canAccessProject(input.projectId);
  const session = await dal.verifySession();
  const supabase = createAdminClient();

  // Fetch target event to verify existence and company boundary
  const { data: targetEvent, error: fetchErr } = await supabase
    .from("project_events")
    .select("*")
    .eq("id", input.targetEventId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (fetchErr || !targetEvent) {
    throw new Error("Target event for correction not found or inaccessible.");
  }

  // 1. Create a new event of type 'event_corrected'
  const correctionEvent = await recordProjectEvent({
    projectId: input.projectId,
    companyId: session.profile.companyId,
    eventType: "event_corrected",
    actorType: "authenticated_user",
    actorId: session.authUserId,
    actorName: session.profile.fullName || session.email,
    title: input.correctionTitle,
    summary: input.correctionSummary,
    sourceSystem: "crab",
    relatedEntityType: targetEvent.related_entity_type,
    relatedEntityId: targetEvent.related_entity_id,
    structuredDetails: {
      supersededEventId: targetEvent.id,
      supersededEventTitle: targetEvent.title,
      correctedDetails: input.correctedDetails || {},
      reason: input.correctionSummary,
    },
    evidenceReferences: [
      {
        title: `Superseded Event: ${targetEvent.title}`,
        type: "crab_decision",
        id: targetEvent.id,
      },
    ],
  });

  // 2. Link with 'supersedes' relationship
  const edge = await linkProjectEvents({
    projectId: input.projectId,
    sourceEventId: correctionEvent.id,
    targetEventId: targetEvent.id,
    relationshipType: "supersedes",
    confidence: "confirmed_native",
    rationale: input.correctionSummary,
  });

  revalidatePath(`/projects/${input.projectId}`);
  return { correctionEvent, edge };
}

/**
 * Creates an explicitly scheduled future operation.
 * Enforces that scheduledFor is in the future, creates an audit event, and registers scheduled status.
 */
export async function scheduleFutureAction(input: {
  projectId: string;
  title: string;
  scheduledFor: string;
  actionType: string;
  payload?: Record<string, unknown>;
}): Promise<ProjectEvent> {
  await dal.canAccessProject(input.projectId);
  const session = await dal.verifySession();

  const scheduledTime = new Date(input.scheduledFor).getTime();
  if (isNaN(scheduledTime) || scheduledTime <= Date.now()) {
    throw new Error("Invalid schedule time: Scheduled action must be set to a future timestamp.");
  }

  const scheduledEvent = await recordProjectEvent({
    projectId: input.projectId,
    companyId: session.profile.companyId,
    eventType: `scheduled_${input.actionType}`,
    actorType: "authenticated_user",
    actorId: session.authUserId,
    actorName: session.profile.fullName || session.email,
    title: input.title,
    summary: `Action scheduled for ${new Date(input.scheduledFor).toUTCString()}`,
    sourceSystem: "crab",
    occurredAt: new Date().toISOString(), // Recorded time of scheduling
    structuredDetails: {
      isScheduled: true,
      scheduledFor: input.scheduledFor,
      actionType: input.actionType,
      scheduleStatus: "pending",
      authorId: session.authUserId,
      payload: input.payload || {},
    },
  });

  revalidatePath(`/projects/${input.projectId}`);
  return scheduledEvent;
}

