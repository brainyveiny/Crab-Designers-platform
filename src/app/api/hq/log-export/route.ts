import { NextRequest, NextResponse } from "next/server";
import { verifySession, requireRole } from "@/lib/dal";
import { universalLog, logEvent } from "@/lib/hq/universal-log";
import { store4 } from "@/lib/hq/phase4-store";
import { store3 } from "@/lib/hq/phase3-store";
import { filterLog, logToCsv, logToJson } from "@/lib/hq/phase4";

export const dynamic = "force-dynamic";

/** Manager export of the universal log (filtered). The export itself is logged. */
export async function GET(req: NextRequest) {
  await verifySession();
  await requireRole(["founder", "admin", "manager"]);
  store4(); store3();
  const sp = req.nextUrl.searchParams;
  const format = sp.get("format") === "json" ? "json" : "csv";
  const rows = filterLog(universalLog(), {
    projectId: sp.get("project") ?? undefined, person: sp.get("person") ?? undefined,
    category: sp.get("category") ?? undefined, q: sp.get("q") ?? undefined,
    from: sp.get("from") ? `${sp.get("from")}T00:00:00.000Z` : undefined,
    to: sp.get("to") ? `${sp.get("to")}T23:59:59.999Z` : undefined,
  });
  logEvent({ action: "log.exported", detail: `Universal log exported as ${format.toUpperCase()} (${rows.length} entries, filtered)`, actor: "Manager" });
  return new NextResponse(format === "json" ? logToJson(rows) : logToCsv(rows), {
    headers: {
      "Content-Type": format === "json" ? "application/json" : "text/csv",
      "Content-Disposition": `attachment; filename="crab-universal-log.${format}"`,
    },
  });
}
