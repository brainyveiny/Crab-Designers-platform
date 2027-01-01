import "server-only";
import { chainAppend, type ChainedAudit } from "./phase3";
import { categoryOf } from "./phase4";

/**
 * Universal activity log (Phase 4): ONE append-only hash-chained stream for
 * everything that moves in Designer Studio — tickets, access codes, break-glass,
 * standards, spend, privacy, teams, channels/messages. Phase 1/3 stores and the
 * Phase 4 store all append here; /log is the manager view. Synthetic demo,
 * in-memory; persistence = migration 20261021000016 (written, not applied).
 */
const g = globalThis as unknown as { __crabUniversalLog?: ChainedAudit[] };
export const universalLog = (): ChainedAudit[] => (g.__crabUniversalLog ??= []);

export function logEvent(e: { action: string; detail: string; actor: string; projectId?: string; category?: string; createdAt?: string }): ChainedAudit {
  return chainAppend(universalLog(), { ...e, category: e.category ?? categoryOf(e.action) });
}
/** Best-effort project attribution for legacy Phase 1/3 audit details. */
export function inferProject(detail: string): string | undefined {
  const d = detail.toLowerCase();
  if (d.includes("seniors") || d.includes("sen-") || d.includes("demo-school")) return "seniors";
  if (d.includes("pratibha") || d.includes("pra-")) return "pratibha";
  if (d.includes("pulse") || d.includes("pul-")) return "pulse";
  return undefined;
}
