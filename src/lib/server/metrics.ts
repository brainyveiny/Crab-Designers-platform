import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { canAccessProject, NotFoundError } from "@/lib/dal";
import type { Metric, MetricCategory, MetricFreshness } from "@/types";

export const createMetricSchema = z.object({
  projectId: z.string().uuid("Invalid project ID"),
  name: z.string().trim().min(1, "Name is required").max(100),
  category: z.enum(["reach", "engagement", "adoption", "business"]),
  targetValue: z.number().nullable().optional(),
  currentValue: z.number().nullable().optional(),
  unit: z.string().default(""),
  period: z.string().default("monthly"),
});

export const updateMetricSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  category: z.enum(["reach", "engagement", "adoption", "business"]).optional(),
  targetValue: z.number().nullable().optional(),
  currentValue: z.number().nullable().optional(),
  unit: z.string().optional(),
  period: z.string().optional(),
  freshness: z.enum(["fresh", "stale", "unavailable"]).optional(),
});

export type CreateMetricInput = z.infer<typeof createMetricSchema>;
export type UpdateMetricInput = z.infer<typeof updateMetricSchema>;

function mapMetricRow(row: Record<string, unknown>): Metric {
  return {
    id: row.id as string,
    projectId: row.project_id as string,
    name: row.name as string,
    definition: "",
    category: row.category as MetricCategory,
    unit: (row.unit as string) || "",
    value: (row.current_value as number) ?? null,
    formattedValue: row.current_value !== null ? `${row.current_value}${row.unit || ""}` : null,
    target: (row.target_value as number) ?? null,
    period: (row.period as string) || "monthly",
    source: "manual",
    sourceLink: null,
    lastUpdatedAt: row.updated_at as string,
    freshness: (row.freshness as MetricFreshness) || "fresh",
    visibility: "project",
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/**
 * Fetches metrics for an authorized project.
 */
export async function getMetrics(projectId: string): Promise<Metric[]> {
  await canAccessProject(projectId);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("metrics")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch metrics: ${error.message}`);
  }

  return (data || []).map(mapMetricRow);
}

/**
 * Creates a project metric.
 */
export async function createMetric(input: CreateMetricInput): Promise<Metric> {
  const parsed = createMetricSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const { session } = await canAccessProject(parsed.data.projectId, "contributor");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("metrics")
    .insert({
      project_id: parsed.data.projectId,
      name: parsed.data.name,
      category: parsed.data.category,
      target_value: parsed.data.targetValue ?? null,
      current_value: parsed.data.currentValue ?? null,
      unit: parsed.data.unit,
      period: parsed.data.period,
      freshness: "fresh",
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to create metric: ${error?.message || "Unknown error"}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "create",
    entity_type: "metric",
    entity_id: data.id,
    after_state: data,
  });

  revalidatePath(`/projects/${parsed.data.projectId}`);
  return mapMetricRow(data);
}

/**
 * Updates a project metric.
 */
export async function updateMetric(metricId: string, input: UpdateMetricInput): Promise<Metric> {
  const parsed = updateMetricSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const supabase = await createClient();
  const { data: current, error: fetchErr } = await supabase
    .from("metrics")
    .select("*")
    .eq("id", metricId)
    .single();

  if (fetchErr || !current) {
    throw new NotFoundError("Metric not found.");
  }

  const { session } = await canAccessProject(current.project_id, "contributor");

  const updatePayload: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) updatePayload.name = parsed.data.name;
  if (parsed.data.category !== undefined) updatePayload.category = parsed.data.category;
  if (parsed.data.targetValue !== undefined) updatePayload.target_value = parsed.data.targetValue;
  if (parsed.data.currentValue !== undefined) updatePayload.current_value = parsed.data.currentValue;
  if (parsed.data.unit !== undefined) updatePayload.unit = parsed.data.unit;
  if (parsed.data.period !== undefined) updatePayload.period = parsed.data.period;
  if (parsed.data.freshness !== undefined) updatePayload.freshness = parsed.data.freshness;

  const { data: updated, error: updateErr } = await supabase
    .from("metrics")
    .update(updatePayload)
    .eq("id", metricId)
    .select()
    .single();

  if (updateErr || !updated) {
    throw new Error(`Failed to update metric: ${updateErr?.message || "Unknown error"}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "update",
    entity_type: "metric",
    entity_id: metricId,
    before_state: current,
    after_state: updated,
  });

  revalidatePath(`/projects/${current.project_id}`);
  return mapMetricRow(updated);
}
