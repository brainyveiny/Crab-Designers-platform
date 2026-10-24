"use server";

import { revalidatePath } from "next/cache";
import {
  getOrganization,
  getOrganizationMembers,
  getPendingInvitations,
  inviteMember,
  revokeInvitation,
  updateMemberRole,
  setMemberStatus,
  removeMember,
  transferOrganizationOwnership,
  type InviteMemberInput,
  type UpdateMemberRoleInput,
} from "@/lib/server/organization";
import { getVentures } from "@/lib/server/ventures";
import type { Organization, User, Invitation, Venture } from "@/types";

export type ActionResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

/**
 * Server action to fetch accessible ventures.
 */
export async function getVenturesAction(): Promise<ActionResult<Venture[]>> {
  try {
    const ventures = await getVentures();
    return { success: true, data: ventures };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load ventures.";
    return { success: false, error: message };
  }
}

/**
 * Server action to fetch organization details.
 */
export async function getOrganizationAction(): Promise<ActionResult<Organization>> {
  try {
    const org = await getOrganization();
    return { success: true, data: org };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load organization.";
    return { success: false, error: message };
  }
}

/**
 * Server action to fetch members in the user's organization.
 */
export async function getOrganizationMembersAction(): Promise<ActionResult<User[]>> {
  try {
    const members = await getOrganizationMembers();
    return { success: true, data: members };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load organization members.";
    return { success: false, error: message };
  }
}

/**
 * Server action to fetch pending invitations.
 */
export async function getPendingInvitationsAction(): Promise<ActionResult<Invitation[]>> {
  try {
    const invites = await getPendingInvitations();
    return { success: true, data: invites };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load invitations.";
    return { success: false, error: message };
  }
}

/**
 * Server action to invite a new member.
 * Returns the generated invitation token so the admin can copy/share it.
 * Note: External email delivery is not configured.
 */
export async function inviteMemberAction(
  input: InviteMemberInput
): Promise<ActionResult<{ invitation: Invitation; token: string; expiresAt: string }>> {
  try {
    const result = await inviteMember(input);
    revalidatePath("/settings");
    return {
      success: true,
      data: {
        invitation: result,
        token: result.token,
        expiresAt: result.expiresAt,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create invitation.";
    return { success: false, error: message };
  }
}

/**
 * Server action to revoke a pending invitation.
 */
export async function revokeInvitationAction(
  invitationId: string
): Promise<ActionResult<boolean>> {
  try {
    await revokeInvitation(invitationId);
    revalidatePath("/settings");
    return { success: true, data: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to revoke invitation.";
    return { success: false, error: message };
  }
}

/**
 * Server action to update a member's role.
 */
export async function updateMemberRoleAction(
  input: UpdateMemberRoleInput
): Promise<ActionResult<boolean>> {
  try {
    await updateMemberRole(input);
    revalidatePath("/settings");
    return { success: true, data: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update member role.";
    return { success: false, error: message };
  }
}

/**
 * Server action to suspend or reactivate a member.
 */
export async function setMemberStatusAction(
  userId: string,
  status: "active" | "suspended"
): Promise<ActionResult<boolean>> {
  try {
    await setMemberStatus(userId, status);
    revalidatePath("/settings");
    return { success: true, data: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update member status.";
    return { success: false, error: message };
  }
}

/**
 * Server action to remove (deactivate) a member.
 */
export async function removeMemberAction(
  userId: string
): Promise<ActionResult<boolean>> {
  try {
    await removeMember(userId);
    revalidatePath("/settings");
    return { success: true, data: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to remove member.";
    return { success: false, error: message };
  }
}

/**
 * Server action to transfer organization ownership.
 */
export async function transferOwnershipAction(
  newFounderUserId: string
): Promise<ActionResult<boolean>> {
  try {
    await transferOrganizationOwnership(newFounderUserId);
    revalidatePath("/settings");
    return { success: true, data: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to transfer ownership.";
    return { success: false, error: message };
  }
}
