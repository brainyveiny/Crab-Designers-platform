"use server";

import {
  createCompanyObjective,
  updateCompanyObjective,
  deleteCompanyObjective,
} from "@/lib/server/pulse";
import { linkVentureToObjective } from "@/lib/server/ventures";
import { verifySession, requirePermission } from "@/lib/dal";
import { revalidatePath } from "next/cache";

export interface StrategyActionResult {
  success: boolean;
  error?: string;
  data?: unknown;
}

/**
 * Server Action: Create a new strategic company objective.
 * Restricted to founders and admins.
 */
export async function createObjectiveAction(
  formData: FormData
): Promise<StrategyActionResult> {
  try {
    await requirePermission("manage_organization");

    const title = formData.get("title")?.toString().trim();
    if (!title) {
      return { success: false, error: "Objective title is required." };
    }

    const description = formData.get("description")?.toString().trim() || "";
    const timeHorizon = formData.get("timeHorizon")?.toString().trim() || "Q4 2026";
    const status = (formData.get("status")?.toString() || "active") as
      | "draft"
      | "active"
      | "achieved"
      | "paused"
      | "cancelled";
    const priority = (formData.get("priority")?.toString() || "medium") as
      | "critical"
      | "high"
      | "medium"
      | "low";
    const targetMetric = formData.get("targetMetric")?.toString().trim() || null;
    const currentMetricValue = formData.get("currentMetricValue")?.toString().trim() || null;
    const ownerId = formData.get("ownerId")?.toString().trim() || null;

    const objective = await createCompanyObjective({
      title,
      description,
      timeHorizon,
      status,
      priority,
      targetMetric,
      currentMetricValue,
      ownerId: ownerId || undefined,
    });

    revalidatePath("/strategy");
    revalidatePath("/");
    return { success: true, data: objective };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create objective.",
    };
  }
}

/**
 * Server Action: Update an existing strategic company objective.
 */
export async function updateObjectiveAction(
  objectiveId: string,
  formData: FormData
): Promise<StrategyActionResult> {
  try {
    await requirePermission("manage_organization");

    if (!objectiveId) {
      return { success: false, error: "Objective ID is required." };
    }

    const title = formData.get("title")?.toString().trim();
    const description = formData.get("description")?.toString().trim();
    const timeHorizon = formData.get("timeHorizon")?.toString().trim();
    const status = formData.get("status")?.toString() as
      | "draft"
      | "active"
      | "achieved"
      | "paused"
      | "cancelled"
      | undefined;
    const priority = formData.get("priority")?.toString() as
      | "critical"
      | "high"
      | "medium"
      | "low"
      | undefined;
    const targetMetric = formData.get("targetMetric")?.toString().trim();
    const currentMetricValue = formData.get("currentMetricValue")?.toString().trim();
    const ownerId = formData.get("ownerId")?.toString().trim();

    const objective = await updateCompanyObjective(objectiveId, {
      title: title || undefined,
      description: description !== undefined ? description : undefined,
      timeHorizon: timeHorizon || undefined,
      status: status || undefined,
      priority: priority || undefined,
      targetMetric: targetMetric !== undefined ? targetMetric || null : undefined,
      currentMetricValue: currentMetricValue !== undefined ? currentMetricValue || null : undefined,
      ownerId: ownerId !== undefined ? ownerId || null : undefined,
    });

    revalidatePath("/strategy");
    revalidatePath("/");
    return { success: true, data: objective };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update objective.",
    };
  }
}

/**
 * Server Action: Delete a strategic company objective.
 */
export async function deleteObjectiveAction(
  objectiveId: string
): Promise<StrategyActionResult> {
  try {
    await requirePermission("manage_organization");
    await deleteCompanyObjective(objectiveId);

    revalidatePath("/strategy");
    revalidatePath("/");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete objective.",
    };
  }
}

/**
 * Server Action: Link or unlink a venture to/from a strategic objective.
 */
export async function linkVentureObjectiveAction(
  ventureId: string,
  objectiveId: string | null
): Promise<StrategyActionResult> {
  try {
    const session = await verifySession();
    if (session.profile.role === "creator") {
      return { success: false, error: "Creators cannot modify strategic venture alignment." };
    }

    const updatedVenture = await linkVentureToObjective(ventureId, objectiveId);

    revalidatePath("/strategy");
    revalidatePath("/portfolio");
    revalidatePath("/");
    return { success: true, data: updatedVenture };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to link venture to objective.",
    };
  }
}
