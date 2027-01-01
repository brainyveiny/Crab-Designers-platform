import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Header } from "@/components/navigation/sidebar";
import { getShellContext } from "@/lib/server/shell-context";
import { HQ_PROJECTS } from "@/lib/hq/phase1";
import { store4 } from "@/lib/hq/phase4-store";
import { visibleChannels, unreadCount, projectRole, canAdminister, canPost } from "@/lib/hq/phase4";
import { postAction, pinAction, deleteMessageAction, createChannelAction, renameChannelAction, archiveChannelAction, markReadAction } from "./actions";

export const metadata = { title: "Channels — Crab Designer Platform" };
export const dynamic = "force-dynamic";
const card = "p-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]";
const sub = "text-[12px] text-[var(--text-secondary)]";
const input = "h-9 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)]";
const btn = "h-9 px-3 rounded-[var(--radius-sm)] bg-[var(--brand)] text-[var(--text-inverse)] text-[12px] font-medium";
const small = "px-2 h-7 rounded border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]";
const badge = "px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[11px] text-[var(--text-secondary)]";

/** Phase 4: Discord-like project channels (synthetic demo, local only). */
export default async function ChannelsPage({ searchParams }: { searchParams?: Promise<Record<string, string>> }) {
  const sp = searchParams ? await searchParams : {};
  const { currentUser, ventures } = await getShellContext();
  const s = store4();
  const as = s.people.some((p) => p.id === sp.as) ? sp.as : "vamshi";
  const projectId = HQ_PROJECTS.some((p) => p.id === sp.project) ? sp.project : "seniors";
  const channels = visibleChannels(s.members, as, s.channels, projectId);
  const active = channels.find((c) => c.id === sp.channel) ?? channels[0];
  const messages = active ? s.messages.filter((m) => m.channelId === active.id) : [];
  const pinned = messages.filter((m) => m.pinned && !m.deletedAt);
  const role = projectRole(s.members, as, projectId);
  const manager = canAdminister(s.members, as, projectId);
  const q = (patch: Record<string, string>) => `/channels?${new URLSearchParams({ project: projectId, as, ...(active ? { channel: active.id } : {}), ...patch })}`;
  const back = q({});
  const hidden = (<><input type="hidden" name="as" value={as} /><input type="hidden" name="back" value={back} /></>);

  return (
    <AppShell currentUser={currentUser} ventures={ventures} projects={[]}>
      <Header title="Channels" subtitle="Phase 4 · Discord-like project channels · synthetic demo, local only" />
      <div className="flex-1 overflow-y-auto"><div className="max-w-7xl mx-auto p-4 lg:p-8 space-y-4">
        {sp.error && <div className="p-3 rounded border border-red-500/40 bg-red-500/10 text-[12px] text-red-300">⛔ {sp.error} — denial recorded in <Link className="underline" href="/log">universal log</Link></div>}
        {sp.msg && <div className="p-3 rounded border border-emerald-500/40 bg-emerald-500/10 text-[12px] text-emerald-300">✓ Done — recorded in the universal log.</div>}
        <div className="flex flex-wrap gap-2 items-center">
          {HQ_PROJECTS.map((p) => <Link key={p.id} href={`/channels?project=${p.id}&as=${as}`} className={`${small} inline-flex items-center ${p.id === projectId ? "bg-[var(--bg-active)] text-[var(--text-primary)]" : ""}`}>{p.name}</Link>)}
          <span className="w-px h-6 bg-[var(--border-subtle)]" />
          <span className={sub}>Viewing as (demo persona):</span>
          {s.people.map((p) => <Link key={p.id} href={`/channels?project=${projectId}&as=${p.id}`} className={`${small} inline-flex items-center ${p.id === as ? "bg-[var(--bg-active)] text-[var(--text-primary)]" : ""}`}>{p.name.split(" ")[0]}</Link>)}
          <span className={badge}>{role ? `${role} in ${projectId}` : `no access to ${projectId}`}</span>
          <Link href={`/teams?as=${as}`} className={`${small} inline-flex items-center ml-auto`}>Teams & sub-teams →</Link>
          <Link href="/log" className={`${small} inline-flex items-center`}>Universal log →</Link>
        </div>

        <div className="grid md:grid-cols-[240px_1fr] gap-4 items-start">
          <aside className={`${card} space-y-1`}>
            <div className="text-[11px] uppercase tracking-wide text-[var(--text-tertiary)]">{projectId} channels</div>
            {channels.length === 0 && <p className={sub}>No channels visible — you are not in this project (or were removed). Removal revokes access immediately.</p>}
            {channels.map((c) => {
              const unread = unreadCount(s.messages, c.id, as, s.lastRead[`${as}:${c.id}`]);
              return (
                <Link key={c.id} href={q({ channel: c.id })} className={`flex items-center gap-2 px-2 py-1.5 rounded text-[13px] ${active?.id === c.id ? "bg-[var(--bg-active)] text-[var(--text-primary)]" : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"}`}>
                  <span className="text-[var(--text-tertiary)]">{c.visibility === "private" ? "🔒" : "#"}</span>
                  <span className="flex-1 truncate">{c.name}{c.archivedAt ? " (archived)" : ""}</span>
                  {unread > 0 && <span className="px-1.5 rounded-full bg-red-500 text-white text-[10px] font-semibold">{unread}</span>}
                </Link>);
            })}
            {manager && (
              <form action={createChannelAction} className="pt-3 mt-2 border-t border-[var(--border-subtle)] space-y-2">
                {hidden}<input type="hidden" name="projectId" value={projectId} />
                <div className="text-[12px] font-semibold text-[var(--text-primary)]">New channel (manager)</div>
                <input name="name" placeholder="channel-name" required className={`${input} w-full`} />
                <input name="topic" placeholder="Topic" className={`${input} w-full`} />
                <select name="visibility" className={`${input} w-full`}><option value="project">Project-wide</option><option value="private">Private (listed people)</option></select>
                <input name="memberIds" placeholder="Private member ids, comma-sep (priya,ravi)" className={`${input} w-full`} />
                <button className={`${btn} w-full`}>Create channel</button>
              </form>)}
          </aside>

          <section className={`${card} space-y-3 min-w-0`}>
            {!active && <p className={sub}>Pick a project you belong to, or ask a manager to add you in Teams.</p>}
            {active && <>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">{active.visibility === "private" ? "🔒" : "#"}{active.name}</h3>
                <span className={sub}>{active.topic}</span>
                {active.archivedAt && <span className={badge}>archived</span>}
                <form action={markReadAction} className="ml-auto">{hidden}<input type="hidden" name="channelId" value={active.id} /><button className={small}>Mark read</button></form>
              </div>
              {pinned.length > 0 && <div className="p-2.5 rounded bg-[var(--bg-hover)]/40 text-[12px] text-[var(--text-secondary)]">📌 {pinned.map((m) => m.body).join(" · ")}</div>}
              <div className="space-y-3">
                {messages.map((m) => (
                  <div key={m.id} className="text-[13px]">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <b className="text-[var(--text-primary)]">{m.authorName}</b>
                      <span className="text-[11px] text-[var(--text-tertiary)]">{m.createdAt.slice(0, 16).replace("T", " ")}</span>
                      {m.pinned && <span className={badge}>📌 pinned</span>}
                      {m.mentions.length > 0 && <span className={badge}>mentions {m.mentions.join(", ")}</span>}
                      {!m.deletedAt && <span className="ml-auto flex gap-1">
                        <form action={pinAction}>{hidden}<input type="hidden" name="messageId" value={m.id} /><button className={small}>{m.pinned ? "Unpin" : "Pin"}</button></form>
                        <form action={deleteMessageAction}>{hidden}<input type="hidden" name="messageId" value={m.id} /><button className={small}>Delete</button></form>
                      </span>}
                    </div>
                    <p className={m.deletedAt ? "text-[var(--text-tertiary)] italic" : "text-[var(--text-secondary)]"}>
                      {m.deletedAt ? `Message deleted by ${m.deletedBy} (soft delete — history in universal log)` : m.body}
                    </p>
                  </div>))}
                {messages.length === 0 && <p className={sub}>No messages yet.</p>}
              </div>
              {canPost(s.members, as, projectId) && !active.archivedAt ? (
                <form action={postAction} className="flex gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  {hidden}<input type="hidden" name="channelId" value={active.id} />
                  <input name="body" placeholder={`Message #${active.name} — @Priya to mention`} required className={`${input} flex-1 min-w-0`} />
                  <button className={btn}>Send</button>
                </form>
              ) : <p className={sub}>{active.archivedAt ? "Archived channel — read-only for managers." : "Viewers cannot post. Manager/lead/member role needed."}</p>}
              {manager && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <form action={renameChannelAction} className="flex gap-2">{hidden}<input type="hidden" name="channelId" value={active.id} />
                    <input name="name" placeholder="new-name" required className={input} /><button className={small}>Rename (manager)</button></form>
                  {!active.archivedAt && <form action={archiveChannelAction}>{hidden}<input type="hidden" name="channelId" value={active.id} />
                    <button className={small}>Archive channel (manager)</button></form>}
                </div>)}
            </>}
          </section>
        </div>
        <p className={sub}>Every post, pin, delete, create, rename and archive — and every denied attempt — is appended to the hash-chained universal log. Private channels are visible only to listed people + managers.</p>
      </div></div>
    </AppShell>
  );
}
