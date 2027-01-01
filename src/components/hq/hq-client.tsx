"use client";
import { useState, useTransition } from "react";
import { createCodeAction, revokeCodeAction, redeemCodeAction, ticketAction, newTicketAction } from "@/app/seniors/actions";
import type { AccessCode, Ticket } from "@/lib/hq/phase1";

const input = "w-full h-9 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-hover)]/40 border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)]";
const btn = "h-9 px-3 rounded-[var(--radius-sm)] bg-[var(--brand)] text-[var(--text-inverse)] text-[12px] font-medium disabled:opacity-50";
const ghost = "h-8 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]";

export function AccessPanel({ codes }: { codes: AccessCode[] }) {
  const [shown, setShown] = useState(""); const [msg, setMsg] = useState(""); const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      <form className="grid grid-cols-2 md:grid-cols-5 gap-2" action={(fd) => start(async () => { const r = await createCodeAction(fd); setShown(r.code); })}>
        <input name="label" required placeholder="Label e.g. Seniors verifier team" className={`${input} col-span-2`} />
        <select name="role" className={input}><option value="verifier">Verifier</option><option value="support">Support</option><option value="project_admin">Project admin</option><option value="viewer">Viewer</option></select>
        <select name="days" className={input}><option value="7">7 days</option><option value="30">30 days</option><option value="1">1 day</option></select>
        <button className={btn} disabled={pending}>Create access code</button>
        <input type="hidden" name="maxUses" value="5" />
      </form>
      {shown && <div className="p-3 rounded-[var(--radius-md)] border border-emerald-500/40 bg-emerald-500/10 text-[13px]">Share once — stored hashed only: <code className="font-mono font-semibold">{shown}</code></div>}
      <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] overflow-hidden">
        {codes.map((c) => (
          <div key={c.id} className="p-3 flex flex-wrap items-center gap-2 text-[12px] bg-[var(--bg-surface)]">
            <span className="font-medium text-[var(--text-primary)]">{c.label}</span>
            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-hover)]">{c.role}</span>
            <code className="text-[var(--text-tertiary)]">{c.hint}</code>
            <span className="text-[var(--text-tertiary)]">uses {c.uses}/{c.maxUses} · expires {c.expiresAt.slice(0, 10)}{c.revokedAt ? " · REVOKED" : ""}</span>
            {!c.revokedAt && <button className={`${ghost} ml-auto`} onClick={() => start(async () => revokeCodeAction(c.id))}>Revoke</button>}
          </div>
        ))}
      </div>
      <form className="flex gap-2" action={(fd) => start(async () => { const r = await redeemCodeAction(fd); setMsg(r.message); })}>
        <input name="code" required placeholder="Redeem a project access code (demo: SEN-DEMO-2027-ONLY)" className={input} />
        <button className={btn} disabled={pending}>Redeem</button>
      </form>
      {msg && <p className="text-[12px] text-[var(--text-secondary)]">{msg}</p>}
    </div>
  );
}

export function TicketRow({ t }: { t: Ticket }) {
  const [open, setOpen] = useState(false); const [pending, start] = useTransition();
  const pri = { urgent: "text-red-400", high: "text-orange-400", medium: "text-amber-300", low: "text-[var(--text-tertiary)]" }[t.priority];
  return (
    <div className="bg-[var(--bg-surface)]">
      <button onClick={() => setOpen(!open)} className="w-full p-3.5 flex items-center gap-3 text-left hover:bg-[var(--bg-hover)]">
        <span className="font-mono text-[11px] text-[var(--text-tertiary)] w-14 shrink-0 hidden sm:block">{t.code}</span>
        <span className="px-1.5 py-0.5 rounded bg-[var(--bg-hover)] text-[11px] capitalize shrink-0">{t.type}</span>
        <span className="flex-1 min-w-[120px]"><span className="block truncate text-[13px] font-medium text-[var(--text-primary)]">{t.title}</span>
        <span className="block text-[11px] text-[var(--text-tertiary)]">{t.projectName}{t.schoolName ? ` · ${t.schoolName.replace(" (synthetic)", "")}` : ""} · {t.reporter} ({t.reporterRole}) · {t.assignee}</span></span>
        <span className={`text-[11px] font-semibold uppercase ${pri}`}>{t.priority}</span>
        <span className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] text-[11px] capitalize shrink-0">{t.status.replace("_", " ")}</span>
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-3 text-[12px] text-[var(--text-secondary)]">
          <p>{t.detail}</p>
          {t.comments.map((c) => <div key={c.id} className="p-2.5 rounded bg-[var(--bg-hover)]/40"><b className="text-[var(--text-primary)]">{c.author}</b> — {c.body}</div>)}
          <form className="flex flex-wrap gap-2" action={(fd) => start(async () => ticketAction(t.id, fd))}>
            <select name="status" defaultValue={t.status} className={`${input} w-auto`}><option value="open">Open</option><option value="in_progress">In progress</option><option value="waiting">Waiting</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select>
            <select name="assignee" defaultValue={t.assignee} className={`${input} w-auto`}><option>Unassigned</option><option>Priya Sharma</option><option>Ravi Menon</option><option>Sara Okonkwo</option></select>
            {t.type === "complaint" && <input name="rootCause" placeholder="Root-cause tag (required to resolve complaint)" defaultValue={t.rootCause ?? ""} className={`${input} min-w-[220px]`} />}
            <input name="comment" placeholder="Add comment…" className={`${input} flex-1 min-w-[160px]`} />
            <button className={btn} disabled={pending}>Update</button>
          </form>
        </div>
      )}
    </div>
  );
}

export function NewTicket() {
  const [pending, start] = useTransition();
  return (
    <form className="grid md:grid-cols-6 gap-2 p-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]" action={(fd) => start(async () => newTicketAction(fd))}>
      <select name="projectId" className={input}><option value="seniors">Seniors</option><option value="pratibha">Pratibha-kannada</option><option value="pulse">Pulse</option></select>
      <select name="type" className={input}><option value="ticket">Ticket</option><option value="question">Question</option><option value="complaint">Complaint</option><option value="upgrade">Upgrade</option></select>
      <select name="priority" className={input}><option value="medium">Medium</option><option value="urgent">Urgent</option><option value="high">High</option><option value="low">Low</option></select>
      <select name="schoolId" className={input} defaultValue=""><option value="">No school / n/a</option><option value="demo-school-1">Demo Public School</option><option value="demo-school-2">Demo Vidyalaya</option><option value="demo-school-3">Demo International</option></select>
      <input type="hidden" name="schoolName" value="" />
      <input name="title" required placeholder="New ticket title" className={input} />
      <button className={btn} disabled={pending}>Create ticket</button>
      <input name="detail" placeholder="Detail (optional)" className={`${input} md:col-span-6`} />
    </form>
  );
}
