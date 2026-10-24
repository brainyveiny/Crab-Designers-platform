"use client";

import { useState, useTransition } from "react";
import { User, Invitation, UserRole } from "@/types";
import { RoleBadge, StatusBadge } from "@/components/ui/role-badge";
import { Button, SectionHeader } from "@/components/ui/primitives";
import {
  inviteMemberAction,
  revokeInvitationAction,
  updateMemberRoleAction,
  setMemberStatusAction,
  removeMemberAction,
} from "@/app/settings/actions";
import {
  UserPlus,
  Mail,
  Copy,
  Check,
  AlertCircle,
  Clock,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface TeamManagementProps {
  currentUser: User;
  initialMembers: User[];
  initialInvitations: Invitation[];
}

export function TeamManagement({
  currentUser,
  initialMembers,
  initialInvitations,
}: TeamManagementProps) {
  const [members, setMembers] = useState<User[]>(initialMembers);
  const [invitations, setInvitations] = useState<Invitation[]>(initialInvitations);
  const [isPending, startTransition] = useTransition();

  // Invite modal state
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("member");
  const [inviteResult, setInviteResult] = useState<{ token: string; email: string } | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  // Status message
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const isPrivileged = currentUser.role === "founder" || currentUser.role === "admin";

  // Handle invite submission
  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setMessage(null);
    startTransition(async () => {
      const res = await inviteMemberAction({
        email: inviteEmail.trim(),
        role: inviteRole as "admin" | "manager" | "member" | "viewer" | "collaborator" | "creator",
      });

      if (res.success && res.data) {
        setInvitations((prev) => [res.data!.invitation, ...prev]);
        setInviteResult({
          token: res.data.token,
          email: res.data.invitation.email,
        });
        setInviteEmail("");
      } else {
        setMessage({ text: res.error || "Failed to create invitation.", type: "error" });
      }
    });
  };

  // Handle role update
  const handleRoleChange = (userId: string, newRole: UserRole) => {
    setMessage(null);
    startTransition(async () => {
      const res = await updateMemberRoleAction({
        userId,
        role: newRole as "admin" | "manager" | "member" | "viewer" | "collaborator" | "creator",
      });

      if (res.success) {
        setMembers((prev) =>
          prev.map((m) => (m.id === userId ? { ...m, role: newRole } : m))
        );
        setMessage({ text: "Member role updated successfully.", type: "success" });
      } else {
        setMessage({ text: res.error || "Failed to update role.", type: "error" });
      }
    });
  };

  // Handle status toggle (suspend/reactivate)
  const handleStatusToggle = (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "active" ? "suspended" : "active";
    setMessage(null);
    startTransition(async () => {
      const res = await setMemberStatusAction(userId, nextStatus);
      if (res.success) {
        setMembers((prev) =>
          prev.map((m) => (m.id === userId ? { ...m, status: nextStatus } : m))
        );
        setMessage({
          text: `Member status set to ${nextStatus}.`,
          type: "success",
        });
      } else {
        setMessage({ text: res.error || "Failed to update status.", type: "error" });
      }
    });
  };

  // Handle member removal
  const handleRemoveMember = (userId: string, name: string) => {
    if (!confirm(`Are you sure you want to deactivate ${name}? They will lose platform access.`)) {
      return;
    }
    setMessage(null);
    startTransition(async () => {
      const res = await removeMemberAction(userId);
      if (res.success) {
        setMembers((prev) =>
          prev.map((m) => (m.id === userId ? { ...m, status: "deactivated" } : m))
        );
        setMessage({ text: `${name} has been deactivated.`, type: "success" });
      } else {
        setMessage({ text: res.error || "Failed to remove member.", type: "error" });
      }
    });
  };

  // Handle invite revocation
  const handleRevokeInvite = (invitationId: string) => {
    setMessage(null);
    startTransition(async () => {
      const res = await revokeInvitationAction(invitationId);
      if (res.success) {
        setInvitations((prev) => prev.filter((i) => i.id !== invitationId));
        setMessage({ text: "Invitation revoked.", type: "success" });
      } else {
        setMessage({ text: res.error || "Failed to revoke invitation.", type: "error" });
      }
    });
  };

  const copyTokenToClipboard = (token: string) => {
    navigator.clipboard.writeText(token);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2500);
  };

  return (
    <div className="space-y-8">
      {/* Feedback Alert */}
      {message && (
        <div
          className={cn(
            "p-3 rounded-[var(--radius-md)] text-[12px] flex items-center justify-between border",
            message.type === "success"
              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
              : "bg-rose-500/10 text-rose-300 border-rose-500/20"
          )}
        >
          <span>{message.text}</span>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-current opacity-70 hover:opacity-100 p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 1. Team Members List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <SectionHeader
            title="Organization Members"
            subtitle={`${members.length} team members registered`}
          />
          {isPrivileged && (
            <Button
              variant="primary"
              size="sm"
              icon={<UserPlus className="w-3.5 h-3.5" />}
              onClick={() => {
                setInviteResult(null);
                setInviteModalOpen(true);
              }}
            >
              Invite Member
            </Button>
          )}
        </div>

        <div className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden shadow-xs">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-[var(--bg-hover)] text-[var(--text-tertiary)] border-b border-[var(--border-subtle)] text-[11px] font-medium">
              <tr>
                <th className="py-2.5 px-4">Member</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {members.map((member) => {
                const isSelf = member.id === currentUser.id;
                const isFounder = member.role === "founder";

                return (
                  <tr key={member.id} className="hover:bg-[var(--bg-hover)]/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {member.name} {isSelf && <span className="text-[10px] text-[var(--text-tertiary)] font-normal">(You)</span>}
                      </div>
                      <div className="text-[11px] text-[var(--text-tertiary)]">{member.email}</div>
                    </td>
                    <td className="py-3 px-3">
                      {isPrivileged && !isSelf && !isFounder ? (
                        <select
                          disabled={isPending}
                          value={member.role}
                          onChange={(e) => handleRoleChange(member.id, e.target.value as UserRole)}
                          className="px-2 py-1 rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)] capitalize cursor-pointer"
                        >
                          <option value="admin">Admin</option>
                          <option value="manager">Manager</option>
                          <option value="member">Member</option>
                          <option value="viewer">Viewer</option>
                          <option value="collaborator">Collaborator</option>
                        </select>
                      ) : (
                        <RoleBadge role={member.role} />
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={member.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {isPrivileged && !isSelf && !isFounder && (
                        <div className="flex items-center justify-end gap-1.5">
                          {member.status !== "deactivated" && (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleStatusToggle(member.id, member.status)}
                              title={member.status === "active" ? "Suspend member" : "Reactivate member"}
                              className="p-1 rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                            >
                              {member.status === "active" ? (
                                <UserX className="w-3.5 h-3.5 text-amber-400" />
                              ) : (
                                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                              )}
                            </button>
                          )}
                          {member.status !== "deactivated" && (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleRemoveMember(member.id, member.name)}
                              title="Deactivate member"
                              className="p-1 rounded text-[var(--text-tertiary)] hover:text-rose-400 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Pending Invitations */}
      {isPrivileged && (
        <section className="space-y-4">
          <SectionHeader
            title="Pending Invitations"
            subtitle="Invitations created awaiting recipient setup"
          />

          {invitations.length === 0 ? (
            <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-tertiary)] italic">
              No pending invitations.
            </div>
          ) : (
            <div className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden shadow-xs">
              <table className="w-full text-left text-[12px]">
                <thead className="bg-[var(--bg-hover)] text-[var(--text-tertiary)] border-b border-[var(--border-subtle)] text-[11px] font-medium">
                  <tr>
                    <th className="py-2.5 px-4">Invited Email</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Expires</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {invitations.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[var(--bg-hover)]/40 transition-colors">
                      <td className="py-3 px-4 font-medium text-[var(--text-primary)]">
                        {inv.email}
                      </td>
                      <td className="py-3 px-3">
                        <RoleBadge role={inv.role} />
                      </td>
                      <td className="py-3 px-3 text-[11px] text-[var(--text-tertiary)] flex items-center gap-1.5 pt-3.5">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(inv.expiresAt).toLocaleDateString()}</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleRevokeInvite(inv.id)}
                          className="px-2 py-0.5 rounded text-[11px] font-medium text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Invite Member Modal Dialog */}
      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="max-w-md w-full rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl p-6 space-y-5 animate-scale-in">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[var(--text-primary)]" />
                <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Invite Organization Member
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInviteModalOpen(false)}
                className="p-1 rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {inviteResult ? (
              <div className="space-y-4">
                <div className="p-3 rounded-[var(--radius-sm)] bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[12px] space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>Invitation Created in Database!</span>
                  </div>
                  <p className="text-[11px] opacity-90">
                    Recipient: <strong className="text-white">{inviteResult.email}</strong>
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Secure Setup Token
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={inviteResult.token}
                      className="flex-1 px-2.5 py-1.5 text-[11px] font-mono rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[var(--text-primary)] select-all"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => copyTokenToClipboard(inviteResult.token)}
                      icon={copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    >
                      {copiedToken ? "Copied" : "Copy"}
                    </Button>
                  </div>
                </div>

                <div className="p-3 rounded-[var(--radius-sm)] bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-tertiary)] flex items-start gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Note: Outbound email delivery is not configured in this environment. Deliver this token securely to the recipient to complete signup.
                  </span>
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setInviteResult(null);
                      setInviteModalOpen(false);
                    }}
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleInviteSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Recipient Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-2.5 top-2.5" />
                    <input
                      type="email"
                      required
                      placeholder="colleague@company.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-[12px] rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--brand)]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Assigned Role
                  </label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as UserRole)}
                    className="w-full px-2.5 py-1.5 text-[12px] rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand)] capitalize cursor-pointer"
                  >
                    <option value="admin">Admin — Organization settings & members</option>
                    <option value="manager">Manager — Project & cycle planning</option>
                    <option value="member">Member — Standard team contributor</option>
                    <option value="viewer">Viewer — Read-only visibility</option>
                    <option value="collaborator">Collaborator — Scoped explicitly to ventures</option>
                    <option value="creator">Creator — External venture partner</option>
                  </select>
                </div>

                <div className="p-3 rounded-[var(--radius-sm)] bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-tertiary)]">
                  Tokens expire automatically in 7 days and are hashed with SHA-256 before storage in PostgreSQL.
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setInviteModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={isPending || !inviteEmail.trim()}
                  >
                    {isPending ? "Generating..." : "Generate Invitation"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
