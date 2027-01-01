import { isOpenTicket, type Ticket } from "./phase1";
import type { SeniorsSnapshot } from "./seniors-connector";

/** Crab house: Seniors is one room, not a big hall. Future rooms are placeholders. */
export const CRAB_ROOMS = [
  { id: "seniors", name: "Seniors", href: "/seniors", state: "active", note: "Schools, tickets, admissions, team" },
  { id: "next", name: "Next project", href: null, state: "future", note: "Room will open when the project starts" },
  { id: "later", name: "Later projects", href: null, state: "future", note: "Same simple room pattern, one by one" },
] as const;

export interface AttentionItem { label: string; count: number; href: string; urgent: boolean }

export function seniorsAttention(tickets: Ticket[], snap?: SeniorsSnapshot): AttentionItem[] {
  const open = tickets.filter(isOpenTicket);
  return [
    { label: "Urgent / high tickets", count: open.filter(t => t.priority === "urgent" || t.priority === "high").length, href: "/tickets?project=seniors", urgent: true },
    { label: "Open complaints", count: open.filter(t => t.type === "complaint").length, href: "/tickets?project=seniors", urgent: true },
    { label: "Open tickets total", count: open.length, href: "/tickets?project=seniors", urgent: false },
    { label: "Admissions pending", count: snap?.totals.admissionsPending ?? 0, href: "/seniors#admissions", urgent: false },
    { label: "Pilot requests open", count: snap?.totals.pilotRequestsOpen ?? 0, href: "/seniors#admissions", urgent: false },
  ].filter(i => i.count > 0);
}

export function seniorsHealth(result: { ok: boolean; stale?: boolean; fetchedAt?: string; snapshot?: SeniorsSnapshot }): { label: string; detail: string } {
  if (!result.ok) return { label: "Unavailable", detail: "No Seniors numbers shown. Fail-closed, not zero." };
  const demo = result.snapshot?.source === "demo";
  if (result.stale) return { label: "Stale", detail: `Last good update ${result.fetchedAt?.slice(0, 16).replace("T", " ") ?? "unknown"} UTC. Numbers may be old.` };
  return { label: demo ? "Demo data" : "Healthy", detail: demo ? "Synthetic demo numbers, not real Seniors. Read-only." : `Updated ${result.fetchedAt?.slice(0, 16).replace("T", " ") ?? ""} UTC. Read-only.` };
}

/** Direct entry for testing: local development, or temporary Vercel preview only when explicitly enabled. Never production. */
export function isLocalDirectEntry(env: { NODE_ENV?: string; CRAB_DIRECT_ENTRY?: string; VERCEL_ENV?: string }): boolean {
  if (env.VERCEL_ENV === "preview") return env.CRAB_DIRECT_ENTRY === "true";
  return env.NODE_ENV === "development" && env.CRAB_DIRECT_ENTRY !== "false";
}
