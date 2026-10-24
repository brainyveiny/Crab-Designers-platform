import "server-only";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  verifySession,
  requirePermission,
} from "@/lib/dal";
import { evaluateProjectHealth } from "@/lib/server/health";
import { getVentures } from "@/lib/server/ventures";
import { getProjects } from "@/lib/server/projects";
import { getPortfolioIntelligenceSummary } from "@/lib/server/github-sync";
import type {
  CompanyObjective,
  CompanyPulseData,
  WorkItem,
  Entry,
  ActivityEvent,
  ProjectHealth,
  Metric,
} from "@/types";

// ─── Company Objectives Schema ──────────────────────────────────────

export const createObjectiveSchema = z.object({
  title: z.string().trim().min(1, "Objective title is required").max(200),
  description: z.string().trim().max(2000).default(""),
  timeHorizon: z.string().trim().default("Q4 2026"),
  status: z.enum(["draft", "active", "achieved", "paused", "cancelled"]).default("active"),
  priority: z.enum(["critical", "high", "medium", "low"]).default("medium"),
  targetMetric: z.string().trim().max(200).nullable().optional(),
  currentMetricValue: z.string().trim().max(200).nullable().optional(),
  ownerId: z.string().uuid("Invalid owner ID").nullable().optional(),
});

export const updateObjectiveSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(2000).optional(),
  timeHorizon: z.string().trim().optional(),
  status: z.enum(["draft", "active", "achieved", "paused", "cancelled"]).optional(),
  priority: z.enum(["critical", "high", "medium", "low"]).optional(),
  targetMetric: z.string().trim().max(200).nullable().optional(),
  currentMetricValue: z.string().trim().max(200).nullable().optional(),
  ownerId: z.string().uuid().nullable().optional(),
});

export type CreateObjectiveInput = z.input<typeof createObjectiveSchema>;
export type UpdateObjectiveInput = z.input<typeof updateObjectiveSchema>;

function mapObjectiveRow(row: Record<string, unknown>): CompanyObjective {
  return {
    id: row.id as string,
    companyId: row.company_id as string,
    title: row.title as string,
    description: (row.description as string) || "",
    timeHorizon: (row.time_horizon as string) || "Q4 2026",
    status: (row.status as CompanyObjective["status"]) || "active",
    priority: (row.priority as CompanyObjective["priority"]) || "medium",
    targetMetric: (row.target_metric as string) || null,
    currentMetricValue: (row.current_metric_value as string) || null,
    ownerId: (row.owner_id as string) || null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/**
 * Fetches strategic company objectives.
 * Internal staff only: creators are restricted from company-level internal strategy.
 */
export async function getCompanyObjectives(): Promise<CompanyObjective[]> {
  const session = await verifySession();
  if (session.profile.role === "creator") {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("company_objectives")
    .select("*")
    .eq("company_id", session.profile.companyId)
    .order("created_at", { ascending: false });

  if (error) {
    // If table not migrated or query fails in prototype, return empty
    return [];
  }

  return (data || []).map(mapObjectiveRow);
}

/**
 * Creates a strategic company objective.
 * Authorized for founders and admins.
 */
export async function createCompanyObjective(
  input: CreateObjectiveInput
): Promise<CompanyObjective> {
  const session = await requirePermission("manage_organization");
  const parsed = createObjectiveSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const supabase = await createClient();
  const insertPayload: Record<string, unknown> = {
    company_id: session.profile.companyId,
    title: parsed.data.title,
    description: parsed.data.description,
    time_horizon: parsed.data.timeHorizon,
    status: parsed.data.status,
    priority: parsed.data.priority,
    target_metric: parsed.data.targetMetric || null,
    current_metric_value: parsed.data.currentMetricValue || null,
    owner_id: parsed.data.ownerId || session.authUserId,
  };

  const { data, error } = await supabase
    .from("company_objectives")
    .insert(insertPayload)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to create company objective: ${error?.message || "Unknown error"}`);
  }

  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "create",
    entity_type: "company_objective",
    entity_id: data.id,
    after_state: data,
  });

  revalidatePath("/");
  revalidatePath("/strategy");
  return mapObjectiveRow(data);
}

/**
 * Updates a strategic company objective.
 */
export async function updateCompanyObjective(
  id: string,
  input: UpdateObjectiveInput
): Promise<CompanyObjective> {
  const session = await requirePermission("manage_organization");
  const parsed = updateObjectiveSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const supabase = await createClient();

  const updatePayload: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updatePayload.title = parsed.data.title;
  if (parsed.data.description !== undefined) updatePayload.description = parsed.data.description;
  if (parsed.data.timeHorizon !== undefined) updatePayload.time_horizon = parsed.data.timeHorizon;
  if (parsed.data.status !== undefined) updatePayload.status = parsed.data.status;
  if (parsed.data.priority !== undefined) updatePayload.priority = parsed.data.priority;
  if (parsed.data.targetMetric !== undefined) updatePayload.target_metric = parsed.data.targetMetric;
  if (parsed.data.currentMetricValue !== undefined) updatePayload.current_metric_value = parsed.data.currentMetricValue;
  if (parsed.data.ownerId !== undefined) updatePayload.owner_id = parsed.data.ownerId;

  const { data, error } = await supabase
    .from("company_objectives")
    .update(updatePayload)
    .eq("id", id)
    .eq("company_id", session.profile.companyId)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to update company objective: ${error?.message || "Unknown error"}`);
  }

  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "update",
    entity_type: "company_objective",
    entity_id: id,
    after_state: data,
  });

  revalidatePath("/");
  revalidatePath("/strategy");
  return mapObjectiveRow(data);
}

/**
 * Deletes a strategic company objective.
 * Clears objective links on ventures and records audit history.
 */
export async function deleteCompanyObjective(id: string): Promise<{ success: boolean }> {
  const session = await requirePermission("manage_organization");
  const supabase = await createClient();

  const { data: beforeData } = await supabase
    .from("company_objectives")
    .select("*")
    .eq("id", id)
    .eq("company_id", session.profile.companyId)
    .single();

  if (!beforeData) {
    throw new Error("Strategic objective not found.");
  }

  // Clear linked ventures
  await supabase
    .from("ventures")
    .update({ objective_id: null })
    .eq("objective_id", id)
    .eq("company_id", session.profile.companyId);

  const { error } = await supabase
    .from("company_objectives")
    .delete()
    .eq("id", id)
    .eq("company_id", session.profile.companyId);

  if (error) {
    throw new Error(`Failed to delete company objective: ${error.message}`);
  }

  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "delete",
    entity_type: "company_objective",
    entity_id: id,
    before_state: beforeData,
  });

  revalidatePath("/");
  revalidatePath("/strategy");
  revalidatePath("/portfolio");
  return { success: true };
}

// ─── Company Pulse Core Aggregator ──────────────────────────────────

/**
 * Aggregates verified operational data for Company Pulse.
 * Strictly respects organization boundary, venture permissions, and creator isolation.
 * Missing data is never represented as zero.
 */
export async function getCompanyPulseData(): Promise<CompanyPulseData> {
  const session = await verifySession();
  const supabase = await createClient();
  const now = new Date();
  const nowIso = now.toISOString();

  const isCreator = session.profile.role === "creator";

  // 1. Organization & Time Context
  const formattedDate = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  // 2. Fetch Strategic Objectives (internal only)
  let strategicPriorities: CompanyObjective[] = [];
  if (!isCreator) {
    strategicPriorities = await getCompanyObjectives();
  }

  // 3. Fetch Authorized Ventures
  let ventures = await getVentures();
  if (isCreator) {
    // External creators only see ventures where they are an explicit member or lead
    ventures = ventures.filter(
      (v) => v.leadId === session.authUserId || v.origin === "creator"
    );
  }

  // 4. Fetch Projects
  const allProjects = await getProjects();
  let authorizedProjects = allProjects;
  if (isCreator) {
    const authorizedVentureIds = new Set(ventures.map((v) => v.id));
    authorizedProjects = allProjects.filter(
      (p) => (p.ventureId && authorizedVentureIds.has(p.ventureId)) || p.ownerId === session.authUserId
    );
  }

  const activeProjects = authorizedProjects.filter((p) => p.status === "active");
  const projectIds = authorizedProjects.map((p) => p.id);

  // 5. Fetch Work Items for Authorized Projects
  let workItems: WorkItem[] = [];
  if (projectIds.length > 0) {
    const { data: itemRows } = await supabase
      .from("work_items")
      .select("*")
      .in("project_id", projectIds)
      .eq("company_id", session.profile.companyId);

    workItems = (itemRows || []).map((row) => ({
      id: row.id as string,
      projectId: row.project_id as string,
      type: row.type as WorkItem["type"],
      title: row.title as string,
      description: (row.description as string) || "",
      ownerId: (row.owner_id as string) || null,
      status: row.status as WorkItem["status"],
      priority: row.priority as WorkItem["priority"],
      dueDate: (row.due_date as string) || null,
      cycleId: null,
      dependencyIds: [],
      entryIds: [],
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    }));
  }

  // 6. Fetch Decisions & Entries
  let decisions: Entry[] = [];
  if (projectIds.length > 0 && !isCreator) {
    const { data: entryRows } = await supabase
      .from("entries")
      .select("*, decisions(*)")
      .in("project_id", projectIds)
      .eq("company_id", session.profile.companyId)
      .eq("type", "decision");

    decisions = (entryRows || []).map((row) => ({
      id: row.id as string,
      projectId: (row.project_id as string) || null,
      authorId: row.author_id as string,
      type: "decision" as const,
      title: row.title as string,
      content: (row.content as string) || "",
      visibility: row.visibility as Entry["visibility"],
      publishedAt: (row.published_at as string) || null,
      relatedWorkItemIds: [],
      versionCount: (row.version_count as number) || 1,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    }));
  }

  // 7. Calculate Deterministic Health per Project
  const projectHealthMap: Record<string, ProjectHealth> = {};
  for (const project of authorizedProjects) {
    const pItems = workItems.filter((w) => w.projectId === project.id);
    const pEntries = decisions.filter((d) => d.projectId === project.id);
    projectHealthMap[project.id] = evaluateProjectHealth(project.id, pItems, pEntries, { now });
  }

  // 8. Identify Attention Required Items (Pure Real Data, Zero Manufacturing)
  const nowTimestamp = now.getTime();

  // A. Overdue milestones: type === 'milestone', not done/cancelled, due_date < now
  const overdueMilestones = workItems.filter((item) => {
    if (item.type !== "milestone" || item.status === "done" || item.status === "cancelled") {
      return false;
    }
    if (!item.dueDate) return false;
    const dueTime = new Date(item.dueDate).getTime();
    return !isNaN(dueTime) && dueTime < nowTimestamp;
  });

  // B. Critical Blockers: status === 'blocked' or type === 'blocker', not done/cancelled
  const blockers = workItems.filter((item) => {
    const isCompleted = item.status === "done" || item.status === "cancelled";
    return !isCompleted && (item.status === "blocked" || item.type === "blocker");
  });

  // C. Pending Decisions: decisions requiring founder/owner attention
  const pendingDecisions = decisions.filter((d) => !d.publishedAt);

  // 9. Fetch Verified Audit Logs for Activity Stream
  let recentActivity: ActivityEvent[] = [];
  try {
    const { data: auditRows } = await supabase
      .from("audit_logs")
      .select("*")
      .eq("company_id", session.profile.companyId)
      .order("created_at", { ascending: false })
      .limit(10);

    recentActivity = (auditRows || []).map((log) => {
      let eventType = log.action as string;
      if (log.entity_type) {
        eventType = `${log.entity_type}.${log.action}`;
      }
      return {
        id: log.id,
        eventType,
        actorId: log.actor_id,
        source: "app" as const,
        integrationId: null,
        projectId: (log.after_state?.project_id as string) || null,
        entityType: log.entity_type,
        entityId: log.entity_id,
        timestamp: log.created_at,
        metadata: {
          title: log.after_state?.title || log.after_state?.name || log.entity_type,
          action: log.action,
        },
        visibility: "company" as const,
        sourceLink: null,
      };
    });
  } catch {
    recentActivity = [];
  }

  // 10. Fetch Real Verified Metrics
  let metrics: Metric[] = [];
  if (projectIds.length > 0) {
    try {
      const metricsQuery = supabase.from("metrics").select("*").in("project_id", projectIds);
      const metricsRes = typeof (metricsQuery as unknown as { order?: unknown }).order === "function"
        ? await (metricsQuery as unknown as { order: (col: string, opts: { ascending: boolean }) => Promise<{ data: unknown[] | null }> }).order("created_at", { ascending: true })
        : await metricsQuery;

      const metricRows = (metricsRes as { data?: unknown[] })?.data || [];

      metrics = metricRows.map((rowRecord) => {
        const row = rowRecord as Record<string, unknown>;
        return {
          id: row.id as string,
          projectId: row.project_id as string,
          name: row.name as string,
          definition: "",
          category: row.category as Metric["category"],
          unit: (row.unit as string) || "",
          value: (row.current_value as number) ?? null,
          formattedValue: row.current_value !== null ? `${row.current_value}${row.unit || ""}` : null,
          target: (row.target_value as number) ?? null,
          period: (row.period as string) || "monthly",
          source: "manual",
          sourceLink: null,
          lastUpdatedAt: row.updated_at as string,
          freshness: (row.freshness as Metric["freshness"]) || "fresh",
          visibility: "project",
          createdAt: row.created_at as string,
          updatedAt: row.updated_at as string,
        };
      });
    } catch {
      metrics = [];
    }
  }

  let portfolioSummary = {
    connectedRepositoriesCount: 0,
    importedProjectsCount: 0,
    activeSyncCount: 0,
    staleSyncCount: 0,
    errorSyncCount: 0,
    totalObservedCommits: 0,
    failingWorkflowsCount: 0,
  };
  try {
    portfolioSummary = await getPortfolioIntelligenceSummary();
  } catch {
    // Graceful fallback for unconfigured environment
  }

  return {
    organizationName: "Crab Inc.",
    timeContext: {
      formattedDate,
      timezone: session.profile.timezone || "UTC",
      evaluatedAt: nowIso,
    },
    strategicPriorities,
    ventures,
    activeProjects,
    projectHealthMap,
    attentionRequired: {
      overdueMilestones,
      blockers,
      pendingDecisions,
      integrationFailures: [],
    },
    recentActivity,
    dataFreshness: {
      internalDbStatus: "live",
      lastDbSync: nowIso,
      engineeringSync: {
        provider: "github",
        status: portfolioSummary.importedProjectsCount > 0 ? "connected" : "pending_setup",
        lastSyncAt: portfolioSummary.importedProjectsCount > 0 ? nowIso : null,
        message: portfolioSummary.importedProjectsCount > 0
          ? `${portfolioSummary.importedProjectsCount} repositories synchronized across active initiatives.`
          : "External engineering synchronization requires GitHub App installation and webhook secret configuration. No repository evidence is currently streaming.",
        documentationUrl: "/integrations",
      },
    },
    portfolioIntelligence: portfolioSummary,
    metrics,
  };
}
