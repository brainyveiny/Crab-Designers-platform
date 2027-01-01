import "server-only";
import {
  type Person, type Team, type TeamMember, type Channel, type Message, type TeamRole,
  parseMentions, validateChannelName, slugChannel, canAdminister, canPost, canAccessChannel, projectRole,
} from "./phase4";
import { logEvent } from "./universal-log";
import { store } from "./store";

/** Phase 4 local in-memory demo store (synthetic people). Persistence = migration 16, not applied. */
interface Store4 {
  people: Person[]; teams: Team[]; members: TeamMember[]; channels: Channel[]; messages: Message[];
  lastRead: Record<string, string>; // `${personId}:${channelId}` -> ISO
}
const g = globalThis as unknown as { __crabHq4?: Store4 };
const T = "2027-01-01T08:00:00.000Z";
function seed(): Store4 {
  const people: Person[] = [
    { id: "vamshi", name: "Vamshi (founder)", email: "vamshi@crab.inc", title: "Founder · manager of all projects" },
    { id: "priya", name: "Priya Sharma", email: "priya@crab.inc", title: "Seniors lead" },
    { id: "ravi", name: "Ravi Menon", email: "ravi@crab.inc", title: "Engineer" },
    { id: "sara", name: "Sara Okonkwo", email: "sara@crab.inc", title: "Support" },
    { id: "ananya", name: "Ananya Rao", email: "ananya@crab.inc", title: "Content (Pratibha)" },
    { id: "kabir", name: "Kabir Das", email: "kabir@crab.inc", title: "Viewer (demo)" },
  ];
  const teams: Team[] = [
    { id: "sen-core", projectId: "seniors", name: "Seniors Core", purpose: "Product + engineering", archivedAt: null, createdBy: "Vamshi (founder)", createdAt: T },
    { id: "sen-support", projectId: "seniors", name: "Seniors Support", purpose: "Tickets, schools, complaints", archivedAt: null, createdBy: "Vamshi (founder)", createdAt: T },
    { id: "sen-schools", projectId: "seniors", name: "School Onboarding", purpose: "Pilot schools sub-team", archivedAt: null, createdBy: "Vamshi (founder)", createdAt: T },
    { id: "pra-content", projectId: "pratibha", name: "Pratibha Content", purpose: "Kannada lessons", archivedAt: null, createdBy: "Vamshi (founder)", createdAt: T },
    { id: "pul-eng", projectId: "pulse", name: "Pulse Engineering", purpose: "Developer platform", archivedAt: null, createdBy: "Vamshi (founder)", createdAt: T },
  ];
  const mem = (teamId: string, projectId: string, personId: string, role: TeamRole): TeamMember =>
    ({ id: `${teamId}-${personId}`, teamId, projectId, personId, role, joinedAt: T, removedAt: null, removedBy: null });
  const members: TeamMember[] = [
    mem("sen-core", "seniors", "vamshi", "manager"), mem("sen-core", "seniors", "priya", "lead"), mem("sen-core", "seniors", "ravi", "member"),
    mem("sen-support", "seniors", "sara", "lead"), mem("sen-support", "seniors", "kabir", "viewer"),
    mem("sen-schools", "seniors", "priya", "lead"), mem("sen-schools", "seniors", "sara", "member"),
    mem("pra-content", "pratibha", "vamshi", "manager"), mem("pra-content", "pratibha", "ananya", "lead"),
    mem("pul-eng", "pulse", "vamshi", "manager"), mem("pul-eng", "pulse", "ravi", "lead"),
  ];
  const ch = (id: string, projectId: string, name: string, topic: string, visibility: Channel["visibility"] = "project", memberIds: string[] = []): Channel =>
    ({ id, projectId, name, topic, visibility, memberIds, archivedAt: null, createdBy: "Vamshi (founder)", createdAt: T });
  const channels: Channel[] = [
    ch("sen-general", "seniors", "general", "Seniors team — everything"),
    ch("sen-support", "seniors", "support", "Tickets & complaints triage"),
    ch("sen-schools", "seniors", "schools", "Pilot schools, onboarding, admissions"),
    ch("sen-announce", "seniors", "announcements", "Manager announcements"),
    ch("sen-managers", "seniors", "managers", "Private: managers only", "private", ["vamshi", "priya"]),
    ch("pra-general", "pratibha", "general", "Pratibha team"),
    ch("pul-general", "pulse", "general", "Pulse team"),
    ch("pul-eng", "pulse", "engineering", "Pulse engineering"),
  ];
  const msg = (id: string, channelId: string, projectId: string, authorId: string, body: string, mins: number, pinned = false): Message => ({
    id, channelId, projectId, authorId, authorName: people.find((p) => p.id === authorId)!.name, body,
    mentions: parseMentions(body, people), pinned, deletedAt: null, deletedBy: null,
    createdAt: new Date(new Date(T).getTime() + mins * 60000).toISOString(),
  });
  const messages: Message[] = [
    msg("m1", "sen-announce", "seniors", "vamshi", "Seniors public page is live. Pilot prep next — tickets in #support, schools in #schools.", 5, true),
    msg("m2", "sen-support", "seniors", "sara", "@Priya SEN-104 parent results complaint is urgent — checking school mapping now.", 20),
    msg("m3", "sen-support", "seniors", "priya", "On it. Roster view needs break-glass linked to SEN-104, no standing access.", 25),
    msg("m4", "sen-general", "seniors", "ravi", "Weekly KPI snapshot is computed in HQ control, never typed.", 40),
    msg("m5", "sen-schools", "seniors", "priya", "Demo Public School onboarding checklist started (golden path).", 55),
    msg("m6", "sen-managers", "seniors", "vamshi", "Private channel demo — only listed managers/leads see this.", 60),
    msg("m7", "pra-general", "pratibha", "ananya", "Class 6 Kannada audio list ready for review.", 70),
    msg("m8", "pul-eng", "pulse", "ravi", "API key rotation reminder ticket PUL-8 picked up.", 80),
  ];
  logEvent({ action: "team.seeded", detail: "Phase 4 demo: 5 sub-teams, 8 channels across Seniors/Pratibha/Pulse (synthetic)", actor: "Vamshi (founder)", projectId: "seniors", createdAt: T });
  return { people, teams, members, channels, messages, lastRead: {} };
}
export const store4 = (): Store4 => (g.__crabHq4 ??= seed());
export const personById = (id: string) => store4().people.find((p) => p.id === id);
const nameOf = (id: string) => personById(id)?.name ?? id;
type Result<T> = { ok: true; value: T } | { ok: false; reason: string };
const deny = (action: string, detail: string, actorId: string, projectId: string, reason: string): Result<never> => {
  logEvent({ action, detail: `${detail} — DENIED: ${reason}`, actor: nameOf(actorId), projectId });
  return { ok: false, reason };
};
/** Sync Phase 1 scoped memberships with team reality: removal revokes, (re)add grants. */
function syncScoped(personId: string, projectId: string, role: TeamRole | null) {
  const person = personById(personId); if (!person) return;
  const s = store();
  for (const m of s.members.filter((x) => x.projectId === projectId && x.email === person.email && !x.revokedAt)) m.revokedAt = new Date().toISOString();
  if (role) s.members.unshift({
    id: crypto.randomUUID(), projectId, userName: person.name, email: person.email,
    role: role === "manager" || role === "lead" ? "project_admin" : role === "member" ? "support" : "viewer",
    source: "assigned", grantedAt: new Date().toISOString(), expiresAt: null, revokedAt: null,
  });
}

// ---- Teams / sub-teams (manager-only) ----
export function createTeam(actorId: string, projectId: string, name: string, purpose: string): Result<Team> {
  const s = store4();
  if (!canAdminister(s.members, actorId, projectId)) return deny("team.create", `create team in ${projectId}`, actorId, projectId, "manager only");
  if (name.trim().length < 2) return { ok: false, reason: "team name too short" };
  const team: Team = { id: crypto.randomUUID(), projectId, name: name.trim(), purpose: purpose.trim(), archivedAt: null, createdBy: nameOf(actorId), createdAt: new Date().toISOString() };
  s.teams.push(team);
  logEvent({ action: "team.created", detail: `${team.name} sub-team created in ${projectId}`, actor: nameOf(actorId), projectId });
  return { ok: true, value: team };
}
export function addMember(actorId: string, teamId: string, personId: string, role: TeamRole): Result<TeamMember> {
  const s = store4(); const team = s.teams.find((t) => t.id === teamId);
  if (!team || team.archivedAt) return { ok: false, reason: "team not found/archived" };
  if (!canAdminister(s.members, actorId, team.projectId)) return deny("team.member_added", `add ${nameOf(personId)} to ${team.name}`, actorId, team.projectId, "manager only");
  if (!personById(personId)) return { ok: false, reason: "unknown person" };
  if (s.members.some((m) => m.teamId === teamId && m.personId === personId && !m.removedAt)) return { ok: false, reason: "already in team" };
  const member: TeamMember = { id: crypto.randomUUID(), teamId, projectId: team.projectId, personId, role, joinedAt: new Date().toISOString(), removedAt: null, removedBy: null };
  s.members.push(member); syncScoped(personId, team.projectId, projectRole(s.members, personId, team.projectId));
  logEvent({ action: "team.member_added", detail: `${nameOf(personId)} added to ${team.name} (${team.projectId}) as ${role} — scoped access granted`, actor: nameOf(actorId), projectId: team.projectId });
  return { ok: true, value: member };
}
export function removeMember(actorId: string, memberId: string): Result<TeamMember> {
  const s = store4(); const member = s.members.find((m) => m.id === memberId && !m.removedAt);
  if (!member) return { ok: false, reason: "member not found" };
  if (!canAdminister(s.members, actorId, member.projectId)) return deny("team.member_removed", `remove ${nameOf(member.personId)}`, actorId, member.projectId, "manager only");
  if (member.personId === actorId) return deny("team.member_removed", "remove self", actorId, member.projectId, "manager cannot remove self");
  const team = s.teams.find((t) => t.id === member.teamId);
  member.removedAt = new Date().toISOString(); member.removedBy = nameOf(actorId); // history preserved
  const remaining = projectRole(s.members, member.personId, member.projectId);
  syncScoped(member.personId, member.projectId, remaining); // null => scoped access revoked immediately
  logEvent({ action: "team.member_removed", detail: `${nameOf(member.personId)} removed from ${team?.name ?? member.teamId} (${member.projectId})${remaining ? `, still ${remaining} via another sub-team` : " — project + channel access revoked immediately"}; history kept in log`, actor: nameOf(actorId), projectId: member.projectId });
  return { ok: true, value: member };
}
/** Swap/move: remove from source team + add to target team/project, one audited move. */
export function moveMember(actorId: string, memberId: string, targetTeamId: string, role?: TeamRole): Result<TeamMember> {
  const s = store4(); const member = s.members.find((m) => m.id === memberId && !m.removedAt);
  const target = s.teams.find((t) => t.id === targetTeamId && !t.archivedAt);
  if (!member || !target) return { ok: false, reason: "member/team not found" };
  if (!canAdminister(s.members, actorId, member.projectId) || !canAdminister(s.members, actorId, target.projectId))
    return deny("team.member_moved", `move ${nameOf(member.personId)} to ${target.name}`, actorId, target.projectId, "manager of both projects only");
  const from = s.teams.find((t) => t.id === member.teamId);
  member.removedAt = new Date().toISOString(); member.removedBy = nameOf(actorId);
  const moved: TeamMember = { id: crypto.randomUUID(), teamId: target.id, projectId: target.projectId, personId: member.personId, role: role ?? member.role, joinedAt: new Date().toISOString(), removedAt: null, removedBy: null };
  s.members.push(moved);
  syncScoped(member.personId, member.projectId, projectRole(s.members, member.personId, member.projectId));
  syncScoped(member.personId, target.projectId, projectRole(s.members, member.personId, target.projectId));
  logEvent({ action: "team.member_moved", detail: `${nameOf(member.personId)} swapped ${from?.name ?? member.teamId} (${member.projectId}) → ${target.name} (${target.projectId}) as ${moved.role}; scoped access updated both sides`, actor: nameOf(actorId), projectId: target.projectId });
  return { ok: true, value: moved };
}
export function setMemberRole(actorId: string, memberId: string, role: TeamRole): Result<TeamMember> {
  const s = store4(); const member = s.members.find((m) => m.id === memberId && !m.removedAt);
  if (!member) return { ok: false, reason: "member not found" };
  if (!canAdminister(s.members, actorId, member.projectId)) return deny("team.role_changed", `role of ${nameOf(member.personId)}`, actorId, member.projectId, "manager only");
  const old = member.role; member.role = role;
  syncScoped(member.personId, member.projectId, projectRole(s.members, member.personId, member.projectId));
  logEvent({ action: "team.role_changed", detail: `${nameOf(member.personId)} ${old} → ${role} in ${member.projectId}`, actor: nameOf(actorId), projectId: member.projectId });
  return { ok: true, value: member };
}

// ---- Channels + messages ----
export function createChannel(actorId: string, projectId: string, name: string, topic: string, visibility: Channel["visibility"], memberIds: string[] = []): Result<Channel> {
  const s = store4();
  if (!canAdminister(s.members, actorId, projectId)) return deny("channel.created", `create #${name} in ${projectId}`, actorId, projectId, "manager only");
  const v = validateChannelName(name); if (!v.ok) return { ok: false, reason: v.reason! };
  if (s.channels.some((c) => c.projectId === projectId && c.name === v.slug && !c.archivedAt)) return { ok: false, reason: `#${v.slug} already exists` };
  const channel: Channel = { id: crypto.randomUUID(), projectId, name: v.slug!, topic: topic.trim(), visibility, memberIds: visibility === "private" ? [...new Set([actorId, ...memberIds])] : [], archivedAt: null, createdBy: nameOf(actorId), createdAt: new Date().toISOString() };
  s.channels.push(channel);
  logEvent({ action: "channel.created", detail: `#${channel.name} (${visibility}) created in ${projectId}`, actor: nameOf(actorId), projectId });
  return { ok: true, value: channel };
}
export function renameChannel(actorId: string, channelId: string, name: string): Result<Channel> {
  const s = store4(); const ch = s.channels.find((c) => c.id === channelId);
  if (!ch) return { ok: false, reason: "channel not found" };
  if (!canAdminister(s.members, actorId, ch.projectId)) return deny("channel.renamed", `#${ch.name}`, actorId, ch.projectId, "manager only");
  const v = validateChannelName(name); if (!v.ok) return { ok: false, reason: v.reason! };
  const old = ch.name; ch.name = v.slug!;
  logEvent({ action: "channel.renamed", detail: `#${old} → #${ch.name} in ${ch.projectId}`, actor: nameOf(actorId), projectId: ch.projectId });
  return { ok: true, value: ch };
}
export function archiveChannel(actorId: string, channelId: string): Result<Channel> {
  const s = store4(); const ch = s.channels.find((c) => c.id === channelId);
  if (!ch) return { ok: false, reason: "channel not found" };
  if (!canAdminister(s.members, actorId, ch.projectId)) return deny("channel.archived", `#${ch.name}`, actorId, ch.projectId, "manager only");
  ch.archivedAt = new Date().toISOString();
  logEvent({ action: "channel.archived", detail: `#${ch.name} archived in ${ch.projectId} (history kept, members locked out)`, actor: nameOf(actorId), projectId: ch.projectId });
  return { ok: true, value: ch };
}
export function postMessage(actorId: string, channelId: string, body: string): Result<Message> {
  const s = store4(); const ch = s.channels.find((c) => c.id === channelId);
  if (!ch) return { ok: false, reason: "channel not found" };
  if (!canAccessChannel(s.members, actorId, ch)) return deny("message.posted", `#${ch.name}`, actorId, ch.projectId, "no channel access");
  if (!canPost(s.members, actorId, ch.projectId)) return deny("message.posted", `#${ch.name}`, actorId, ch.projectId, "viewers cannot post");
  if (!body.trim()) return { ok: false, reason: "empty message" };
  const message: Message = {
    id: crypto.randomUUID(), channelId, projectId: ch.projectId, authorId: actorId, authorName: nameOf(actorId),
    body: body.trim().slice(0, 2000), mentions: parseMentions(body, s.people), pinned: false,
    deletedAt: null, deletedBy: null, createdAt: new Date().toISOString(),
  };
  s.messages.push(message); markRead(actorId, channelId);
  logEvent({ action: "message.posted", detail: `#${ch.name} (${ch.projectId}): "${message.body.slice(0, 80)}"${message.mentions.length ? ` · mentions ${message.mentions.map(nameOf).join(", ")}` : ""}`, actor: nameOf(actorId), projectId: ch.projectId });
  return { ok: true, value: message };
}
export function pinMessage(actorId: string, messageId: string): Result<Message> {
  const s = store4(); const m = s.messages.find((x) => x.id === messageId && !x.deletedAt);
  if (!m) return { ok: false, reason: "message not found" };
  const role = projectRole(s.members, actorId, m.projectId);
  if (!role || (role !== "manager" && role !== "lead")) return deny("message.pinned", `#${m.channelId}`, actorId, m.projectId, "lead/manager only");
  m.pinned = !m.pinned;
  logEvent({ action: m.pinned ? "message.pinned" : "message.unpinned", detail: `message by ${m.authorName} in ${m.projectId}`, actor: nameOf(actorId), projectId: m.projectId });
  return { ok: true, value: m };
}
/** Moderation: manager (or author) soft-deletes; body hidden, record + log preserved. */
export function deleteMessage(actorId: string, messageId: string): Result<Message> {
  const s = store4(); const m = s.messages.find((x) => x.id === messageId && !x.deletedAt);
  if (!m) return { ok: false, reason: "message not found" };
  if (m.authorId !== actorId && !canAdminister(s.members, actorId, m.projectId))
    return deny("message.deleted", `message by ${m.authorName}`, actorId, m.projectId, "manager or author only");
  m.deletedAt = new Date().toISOString(); m.deletedBy = nameOf(actorId); m.pinned = false;
  logEvent({ action: "message.deleted", detail: `message by ${m.authorName} soft-deleted in ${m.projectId} (moderation, history in log)`, actor: nameOf(actorId), projectId: m.projectId });
  return { ok: true, value: m };
}
export function markRead(personId: string, channelId: string) {
  store4().lastRead[`${personId}:${channelId}`] = new Date().toISOString();
}
export { slugChannel };
