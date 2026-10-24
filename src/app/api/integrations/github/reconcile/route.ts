import { NextRequest, NextResponse } from "next/server";
import { verifySession, requireRole } from "@/lib/dal";
import { reconcileAllRepositories, reconcileRepositoryCommits } from "@/lib/server/github-commits";

export const dynamic = "force-dynamic";

/**
 * Endpoint for scheduled and on-demand repository reconciliation.
 * Recovers commits missed during webhook outages or downtime.
 * Guarantees sync watermarks never move backwards.
 */
export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    // 1. Authorization: either valid cron token or authenticated admin/manager session
    const cronKey = req.headers.get("x-crab-reconcile-key");
    const configuredCronKey = process.env.CRAB_RECONCILE_SECRET;

    const isCronAuthorized = configuredCronKey && cronKey === configuredCronKey;

    if (!isCronAuthorized) {
      await verifySession();
      await requireRole(["founder", "admin", "manager"]);
    }

    let mappingId: string | null = null;
    try {
      const body = await req.json();
      mappingId = body?.mappingId || null;
    } catch {
      // Body is optional
    }

    if (mappingId) {
      const singleResult = await reconcileRepositoryCommits(mappingId);
      return NextResponse.json({
        success: singleResult.success,
        mode: "single",
        result: singleResult,
        latencyMs: Date.now() - startTime,
      });
    }

    const allResults = await reconcileAllRepositories();
    return NextResponse.json({
      success: true,
      mode: "all",
      ...allResults,
      latencyMs: Date.now() - startTime,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Reconciliation execution failed";
    return NextResponse.json(
      {
        success: false,
        error: errorMsg,
        latencyMs: Date.now() - startTime,
      },
      { status: 500 }
    );
  }
}
