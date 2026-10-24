import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import crypto from "crypto";
import { createClient } from "@/lib/supabase/server";
import {
  verifySession,
  requirePermission,
  ForbiddenError,
  NotFoundError,
} from "@/lib/dal";
import type { UserRole, AccountStatus, Organization, Invitation, User } from "@/types";

export const inviteMemberSchema = z.object({
  email: z.string().trim().email("Valid email address is required"),
  role: z.enum(["admin", "manager", "member", "viewer", "collaborator", "creator"]).default("member"),
});

export const updateMemberRoleSchema = z.object({
  userId: z.string().uuid("Invalid user ID"),
  role: z.enum(["admin", "manager", "member", "viewer", "collaborator", "creator"]),
});

export type InviteMemberInput = z.input<typeof inviteMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;

/**
 * Fetches organization details for the authenticated user's organization.
 */
export async function getOrganization(): Promise<Organization> {
  const session = await verifySession();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("companies")
    .select("*")
    .eq("id", session.profile.companyId)
    .single();

  if (error || !data) {
    throw new NotFoundError("Organization not found.");
  }

  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

/**
 * Fetches all members of the authenticated user's organization.
 */
export async function getOrganizationMembers(): Promise<User[]> {
  const session = await verifySession();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("company_id", session.profile.companyId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch organization members: ${error.message}`);
  }

  return (data || []).map((row) => ({
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
    role: row.role as UserRole,
    status: row.status as AccountStatus,
    timezone: row.timezone,
    preferences: row.preferences,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

/**
 * Fetches pending invitations for the organization.
 */
export async function getPendingInvitations(): Promise<Invitation[]> {
  await requirePermission("manage_organization");
  const session = await verifySession();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("invitations")
    .select("*")
    .eq("company_id", session.profile.companyId)
    .is("accepted_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch invitations: ${error.message}`);
  }

  return (data || []).map((row) => ({
    id: row.id,
    companyId: row.company_id,
    email: row.email,
    role: row.role as UserRole,
    invitedBy: row.invited_by,
    token: row.token,
    expiresAt: row.expires_at,
    acceptedAt: row.accepted_at,
    createdAt: row.created_at,
  }));
}

/**
 * Invites a new user to the organization.
 * Generates an unforgeable token and records an audit log.
 */
export async function inviteMember(
  input: InviteMemberInput
): Promise<Invitation> {
  const session = await requirePermission("manage_organization");

  const parsed = inviteMemberSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const supabase = await createClient();

  // Check if active user already exists with this email in the organization
  const { data: existingUser } = await supabase
    .from("users")
    .select("id")
    .eq("company_id", session.profile.companyId)
    .eq("email", parsed.data.email.toLowerCase())
    .maybeSingle();

  if (existingUser) {
    throw new Error("A user with this email is already a member of the organization.");
  }

  // Generate cryptographically secure random invitation token
  const token = crypto.randomBytes(32).toString("hex");

  const { data: inv, error } = await supabase
    .from("invitations")
    .insert({
      company_id: session.profile.companyId,
      email: parsed.data.email.toLowerCase(),
      role: parsed.data.role,
      invited_by: session.authUserId,
      token,
      expires_at: new Date(Date.now() + 7 * 86400000).toISOString(), // 7 days expiry
    })
    .select()
    .single();

  if (error || !inv) {
    const errCode = (error as { code?: string })?.code;
    if (
      errCode === "23505" ||
      error?.message?.toLowerCase().includes("unique") ||
      error?.message?.toLowerCase().includes("duplicate")
    ) {
      throw new Error("A pending invitation has already been sent to this email address.");
    }
    throw new Error(`Failed to create invitation: ${error?.message || "Unknown error"}`);
  }

  // Record audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "create",
    entity_type: "invitation",
    entity_id: inv.id,
    after_state: {
      email: inv.email,
      role: inv.role,
      expires_at: inv.expires_at,
    },
  });

  revalidatePath("/settings");
  return {
    id: inv.id,
    companyId: inv.company_id,
    email: inv.email,
    role: inv.role as UserRole,
    invitedBy: inv.invited_by,
    token: inv.token,
    expiresAt: inv.expires_at,
    acceptedAt: inv.accepted_at,
    createdAt: inv.created_at,
  };
}

/**
 * Revokes a pending invitation.
 */
export async function revokeInvitation(invitationId: string): Promise<{ success: boolean }> {
  const session = await requirePermission("manage_organization");
  const supabase = await createClient();

  const { data: beforeData, error: fetchErr } = await supabase
    .from("invitations")
    .select("*")
    .eq("id", invitationId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (fetchErr || !beforeData) {
    throw new NotFoundError("Invitation not found or inaccessible.");
  }

  const { error: deleteErr } = await supabase
    .from("invitations")
    .delete()
    .eq("id", invitationId)
    .eq("company_id", session.profile.companyId);

  if (deleteErr) {
    throw new Error(`Failed to revoke invitation: ${deleteErr.message}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "delete",
    entity_type: "invitation",
    entity_id: invitationId,
    before_state: {
      email: beforeData.email,
      role: beforeData.role,
    },
  });

  revalidatePath("/settings");
  return { success: true };
}

/**
 * Updates a member's role within the organization.
 * Invariant: Cannot demote the final founder.
 */
export async function updateMemberRole(
  input: UpdateMemberRoleInput
): Promise<{ success: boolean }> {
  const session = await requirePermission("manage_organization");

  // Prevent users from changing their own role via this API
  if (input.userId === session.authUserId) {
    throw new ForbiddenError("Users cannot elevate or modify their own role.");
  }

  const parsed = updateMemberRoleSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Validation error: ${parsed.error.issues[0]?.message || "Invalid input"}`);
  }

  const supabase = await createClient();

  const { data: targetUser, error: fetchErr } = await supabase
    .from("users")
    .select("*")
    .eq("id", parsed.data.userId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (fetchErr || !targetUser) {
    throw new NotFoundError("Member not found in this organization.");
  }

  // Final founder protection: if target is founder, ensure there is at least one other active founder
  if (targetUser.role === "founder") {
    const { count } = await supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .eq("company_id", session.profile.companyId)
      .eq("role", "founder")
      .eq("status", "active");

    if (count !== null && count <= 1) {
      throw new ForbiddenError(
        "Cannot demote the final founder. An organization must have at least one active founder."
      );
    }
  }

  const { data: updatedUser, error: updateErr } = await supabase
    .from("users")
    .update({ role: parsed.data.role })
    .eq("id", parsed.data.userId)
    .eq("company_id", session.profile.companyId)
    .select()
    .single();

  if (updateErr || !updatedUser) {
    throw new Error(`Failed to update member role: ${updateErr?.message || "Unknown error"}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "permission_change",
    entity_type: "user",
    entity_id: parsed.data.userId,
    before_state: { role: targetUser.role },
    after_state: { role: updatedUser.role },
  });

  revalidatePath("/settings");
  return { success: true };
}

/**
 * Suspends or reactivates a member's account.
 */
export async function setMemberStatus(
  userId: string,
  newStatus: "active" | "suspended"
): Promise<{ success: boolean }> {
  const session = await requirePermission("manage_organization");

  if (userId === session.authUserId) {
    throw new ForbiddenError("Users cannot alter their own account status.");
  }

  const supabase = await createClient();

  const { data: targetUser, error: fetchErr } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (fetchErr || !targetUser) {
    throw new NotFoundError("Member not found.");
  }

  if (targetUser.role === "founder" && newStatus === "suspended") {
    const { count } = await supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .eq("company_id", session.profile.companyId)
      .eq("role", "founder")
      .eq("status", "active");

    if (count !== null && count <= 1) {
      throw new ForbiddenError("Cannot suspend the final active founder.");
    }
  }

  const { error: updateErr } = await supabase
    .from("users")
    .update({ status: newStatus })
    .eq("id", userId)
    .eq("company_id", session.profile.companyId);

  if (updateErr) {
    throw new Error(`Failed to update account status: ${updateErr.message}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "status_change",
    entity_type: "user",
    entity_id: userId,
    before_state: { status: targetUser.status },
    after_state: { status: newStatus },
  });

  revalidatePath("/settings");
  return { success: true };
}

/**
 * Removes a member from the organization.
 * Safeguard: Cannot remove the final founder.
 */
export async function removeMember(userId: string): Promise<{ success: boolean }> {
  const session = await requirePermission("manage_organization");

  if (userId === session.authUserId) {
    throw new ForbiddenError("Cannot remove yourself. Use ownership transfer to leave.");
  }

  const supabase = await createClient();

  const { data: targetUser, error: fetchErr } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (fetchErr || !targetUser) {
    throw new NotFoundError("Member not found in this organization.");
  }

  if (targetUser.role === "founder") {
    const { count } = await supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .eq("company_id", session.profile.companyId)
      .eq("role", "founder")
      .eq("status", "active");

    if (count !== null && count <= 1) {
      throw new ForbiddenError("Cannot remove the final founder from the organization.");
    }
  }

  // Set status to deactivated to preserve audit trails and historical attribution
  const { error: deleteErr } = await supabase
    .from("users")
    .update({ status: "deactivated" })
    .eq("id", userId)
    .eq("company_id", session.profile.companyId);

  if (deleteErr) {
    throw new Error(`Failed to remove member: ${deleteErr.message}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "delete",
    entity_type: "user",
    entity_id: userId,
    before_state: { status: targetUser.status, role: targetUser.role },
    after_state: { status: "deactivated" },
  });

  revalidatePath("/settings");
  return { success: true };
}

/**
 * Transfers organization ownership to another active member.
 * Strictly authorized only for the current founder.
 */
export async function transferOrganizationOwnership(
  newFounderUserId: string
): Promise<{ success: boolean }> {
  const session = await verifySession();

  if (session.profile.role !== "founder") {
    throw new ForbiddenError("Only an existing organization founder can transfer ownership.");
  }

  if (newFounderUserId === session.authUserId) {
    throw new Error("Target user is already the current founder.");
  }

  const supabase = await createClient();

  // Validate target user belongs to the same organization and is active
  const { data: targetUser, error: targetErr } = await supabase
    .from("users")
    .select("*")
    .eq("id", newFounderUserId)
    .eq("company_id", session.profile.companyId)
    .single();

  if (targetErr || !targetUser) {
    throw new NotFoundError("Target user not found in this organization.");
  }

  if (targetUser.status !== "active") {
    throw new ForbiddenError("Target user must be an active member to receive ownership.");
  }

  // Elevate target user to founder
  const { error: elevateErr } = await supabase
    .from("users")
    .update({ role: "founder" })
    .eq("id", newFounderUserId)
    .eq("company_id", session.profile.companyId);

  if (elevateErr) {
    throw new Error(`Failed to elevate new founder: ${elevateErr.message}`);
  }

  // Demote previous founder to admin
  const { error: demoteErr } = await supabase
    .from("users")
    .update({ role: "admin" })
    .eq("id", session.authUserId)
    .eq("company_id", session.profile.companyId);

  if (demoteErr) {
    throw new Error(`Failed to update previous founder role: ${demoteErr.message}`);
  }

  // Audit log
  await supabase.from("audit_logs").insert({
    company_id: session.profile.companyId,
    actor_id: session.authUserId,
    action: "permission_change",
    entity_type: "organization_ownership",
    entity_id: session.profile.companyId,
    before_state: { founder_id: session.authUserId },
    after_state: { founder_id: newFounderUserId, previous_founder_role: "admin" },
  });

  revalidatePath("/settings");
  return { success: true };
}
