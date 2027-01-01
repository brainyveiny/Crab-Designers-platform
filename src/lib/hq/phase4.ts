import type { ChainedAudit } from "./phase3";

/**
 * Phase 4 — universal log + Discord-like channels + teams/sub-teams (local/synthetic demo).
 * Manager controls enforced here (pure logic) and in phase4-store; UI only reflects them.
 */
export type TeamRole = "manager" | "lead" | "member" | "viewer";
export const ROLE_RANK: Record<TeamRole, number> = { viewer: 0, member: 1, lead: 2, manager: 3 };

export interface Person { id: string; name: string; email: string; title: string }
export interface Team { id: string; projectId: string; name: string; purpose: string; archivedAt: string | null; createdBy: string; createdAt: string }
export interface TeamMember {
  id: string; teamId: string; projectId: string; personId: string; role: TeamRole;
  joinedAt: string; removedAt: string | null; removedBy: string | null; // history preserved, never hard-deleted
}
export interface Channel {
  id: string; projectId: string; name: string; topic: string;
  visibility: "project" | "private"; // private = listed memberIds only (+ managers)
  memberIds: string[]; archivedAt: string | null; createdBy: string; createdAt: string;
}
export interface Message {
  id: string; channelId: string; projectId: string; authorId: string; authorName: string;
  body: string; mentions: string[]; pinned: boolean;
  deletedAt: string | null; deletedBy: string | null; // soft delete: body hidden, record + log kept
  createdAt: string;
}

export const slugChannel = (name: string) =>
  name.toLowerCase().trim().replace(/^#+/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
export function validateChannelName(name: string): { ok: boolean; reason?: string; slug?: string } {
  const slug = slugChannel(name ?? "");
  if (slug.length < 2) return { ok: false, reason: "channel name needs 2+ letters/numbers" };
  return { ok: true, slug };
}
/** @FirstName or @person-id mentions resolved against known people. */
export function parseMentions(body: string, people: Person[]): string[] {
  const found = new Set<string>();
  for (const m of body.matchAll(/@([A-Za-z][\w-]*)/g)) {
    const token = m[1].toLowerCase();
    const p = people.find((x) => x.id === token || x.name.split(" ")[0].toLowerCase() === token);
    if (p) found.add(p.id);
  }
  return [...found];
}

export const activeMembers = (ms: TeamMember[]) => ms.filter((m) => !m.removedAt);
/** Highest active role a person holds in a project (null = no access at all). */
export function projectRole(members: TeamMember[], personId: string, projectId: string): TeamRole | null {
  const roles = activeMembers(members).filter((m) => m.personId === personId && m.projectId === projectId).map((m) => m.role);
  if (!roles.length) return null;
  return roles.sort((a, b) => ROLE_RANK[b] - ROLE_RANK[a])[0];
}
export const isManager = (members: TeamMember[], personId: string, projectId?: string) =>
  activeMembers(members).some((m) => m.personId === personId && m.role === "manager" && (!projectId || m.projectId === projectId));
/** Manager-only control: team/channel administration. Leads can post/pin, not restructure teams. */
export const canAdminister = isManager;
export const canPost = (members: TeamMember[], personId: string, projectId: string) => {
  const r = projectRole(members, personId, projectId);
  return r !== null && ROLE_RANK[r] >= ROLE_RANK.member;
};
export function canAccessChannel(members: TeamMember[], personId: string, ch: Channel): boolean {
  if (ch.archivedAt && !isManager(members, personId, ch.projectId)) return false;
  if (isManager(members, personId, ch.projectId)) return true;
  if (!projectRole(members, personId, ch.projectId)) return false; // removed from project = out immediately
  return ch.visibility === "project" || ch.memberIds.includes(personId);
}
export const visibleChannels = (members: TeamMember[], personId: string, channels: Channel[], projectId?: string) =>
  channels.filter((c) => (!projectId || c.projectId === projectId) && canAccessChannel(members, personId, c));
/** Unread = visible, not deleted, not own, after last-read marker. */
export function unreadCount(messages: Message[], channelId: string, personId: string, lastReadAt?: string | null): number {
  return messages.filter((m) => m.channelId === channelId && !m.deletedAt && m.authorId !== personId &&
    (!lastReadAt || m.createdAt > lastReadAt)).length;
}

// ---- Universal log: filter / search / export over the Phase 3 hash chain ----
export interface LogFilter { projectId?: string; person?: string; category?: string; q?: string; from?: string; to?: string }
export const LOG_CATEGORIES = ["ticket", "access", "break_glass", "team", "channel", "standards", "budget", "kpi", "privacy", "system"] as const;
export function categoryOf(action: string): string {
  const head = action.split(".")[0];
  if (head === "ticket") return "ticket";
  if (head === "access_code" || head === "access_review") return "access";
  if (head === "break_glass") return "break_glass";
  if (head === "team") return "team";
  if (head === "channel" || head === "message") return "channel";
  if (head === "standards") return "standards";
  if (head === "budget") return "budget";
  if (head === "kpi") return "kpi";
  if (head === "privacy") return "privacy";
  return "system";
}
export function filterLog(chain: ChainedAudit[], f: LogFilter): ChainedAudit[] {
  const q = f.q?.trim().toLowerCase();
  return chain.filter((e) =>
    (!f.projectId || f.projectId === "all" || e.projectId === f.projectId) &&
    (!f.person || f.person === "all" || e.actor === f.person) &&
    (!f.category || f.category === "all" || (e.category ?? categoryOf(e.action)) === f.category) &&
    (!f.from || e.createdAt >= f.from) && (!f.to || e.createdAt <= f.to) &&
    (!q || `${e.action} ${e.detail} ${e.actor} ${e.projectId ?? ""}`.toLowerCase().includes(q)));
}
const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
export function logToCsv(rows: ChainedAudit[]): string {
  const head = "seq,created_at,project,category,action,actor,detail,hash,prev_hash";
  return [head, ...rows.map((e) => [e.seq, e.createdAt, e.projectId ?? "", e.category ?? categoryOf(e.action),
    e.action, e.actor, e.detail, e.hash, e.prevHash].map(csvCell).join(","))].join("\n") + "\n";
}
export const logToJson = (rows: ChainedAudit[]) => JSON.stringify(rows, null, 2) + "\n";
