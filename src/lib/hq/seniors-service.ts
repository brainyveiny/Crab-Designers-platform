import "server-only";
import { canAccessProject, type ScopedMembership } from "./phase1";
import { store } from "./store";
import {
  createSeniorsConnector,
  readConnectorConfig,
  SeniorsConnectorError,
  type SeniorsSnapshot,
} from "./seniors-connector";

/**
 * Phase 2 service layer (server-only): scoped access gate + timeout + cache
 * in front of the read-only Seniors connector.
 *
 * Order matters and is fail-closed:
 *  1. Scoped access first — a viewer without Seniors membership gets no data
 *     and the connector is never even called.
 *  2. Fresh cache (within TTL) is served without a network call.
 *  3. Otherwise fetch with a hard timeout. On failure, a stale cached
 *     snapshot may be served ONLY with an explicit stale flag + error note;
 *     with no cache, the result is an error state with no numbers at all.
 * Demo mode is the default and is always labelled as synthetic in the UI.
 */

export type SeniorsSnapshotResult =
  | { ok: true; snapshot: SeniorsSnapshot; stale: boolean; fetchedAt: string; warning?: string }
  | { ok: false; reason: "forbidden" | "connector_error"; message: string; code?: string };

interface CacheEntry { snapshot: SeniorsSnapshot; fetchedAtMs: number }
const g = globalThis as unknown as { __crabSeniorsCache?: CacheEntry };
/** Test hook / manual refresh. */
export function clearSeniorsCache() { g.__crabSeniorsCache = undefined; }

export interface SeniorsViewer {
  orgRole: string;
  memberships?: ScopedMembership[];
}

export async function getSeniorsSnapshot(viewer: SeniorsViewer): Promise<SeniorsSnapshotResult> {
  const memberships = viewer.memberships ?? store().members;
  if (!canAccessProject(viewer.orgRole, memberships, "seniors")) {
    return {
      ok: false,
      reason: "forbidden",
      message: "You do not have scoped access to Seniors. Ask the founder for a Seniors access code.",
    };
  }

  const cfg = readConnectorConfig();
  const cached = g.__crabSeniorsCache;
  const now = Date.now();
  if (cached && cfg.cacheTtlMs > 0 && now - cached.fetchedAtMs < cfg.cacheTtlMs) {
    return { ok: true, snapshot: cached.snapshot, stale: false, fetchedAt: new Date(cached.fetchedAtMs).toISOString() };
  }

  try {
    const connector = createSeniorsConnector(cfg); // throws if http misconfigured
    const snapshot = await connector.fetchSnapshot(AbortSignal.timeout(cfg.timeoutMs));
    g.__crabSeniorsCache = { snapshot, fetchedAtMs: now };
    return { ok: true, snapshot, stale: false, fetchedAt: new Date(now).toISOString() };
  } catch (err) {
    const code = err instanceof SeniorsConnectorError ? err.code : "network";
    const message =
      err instanceof SeniorsConnectorError
        ? err.message
        : "Seniors connector failed unexpectedly.";
    // AbortSignal.timeout surfaces as TimeoutError from fetch; the HTTP
    // adapter already maps it, but guard here too.
    const finalCode =
      err instanceof Error && err.name === "TimeoutError" ? "timeout" : code;
    if (cached) {
      return {
        ok: true,
        snapshot: cached.snapshot,
        stale: true,
        fetchedAt: new Date(cached.fetchedAtMs).toISOString(),
        warning: `Live refresh failed (${finalCode}). Showing last good snapshot — treat numbers as stale.`,
      };
    }
    return { ok: false, reason: "connector_error", message, code: finalCode };
  }
}
