import type { UserRole } from "@/types";
import type { AuthenticatedSession } from "@/lib/dal";

/**
 * Crab Designer Platform — Centralized Permission Engine & Scoped RBAC
 *
 * Implements fine-grained, resource-scoped authorization for:
 * Organization -> Ventures -> Projects -> Work Items -> Entries/Decisions.
 *
 * Core Security Invariants:
 * 1. Deny by default.
 * 2. Cross-company access is strictly forbidden for all operations.
 * 3. Private/confidential resources are strictly isolated to their author.
 *    Organization ownership or administrator status does not grant access.
 * 4. Scoped resource grants (Venture Lead, Project Manager) grant authority
 *    only within their explicitly assigned scope.
 */

export type PermissionAction =
  | "view_organization"
  | "manage_organization"
  | "view_venture"
  | "manage_venture"
  | "manage_venture_membership"
  | "view_project"
  | "manage_project"
  | "create_or_assign_work"
  | "view_confidential_resource"
  | "create_or_approve_decision"
  | "manage_integrations"
  | "export_or_delete_records"
  | "create_submission"
  | "view_submission"
  | "review_submission"
  | "convert_submission";

export interface PermissionContext {
  targetCompanyId?: string;
  ventureId?: string;
  ventureRole?: "lead" | "contributor" | "viewer" | null;
  projectId?: string;
  projectRole?: "owner" | "manager" | "contributor" | "viewer" | null;
  isProjectOwner?: boolean;
  resourceVisibility?: "private" | "project" | "company";
  resourceAuthorId?: string;
  decisionReversibility?: "type_1" | "type_2";
  entityType?: "organization" | "venture" | "project" | "work_item" | "entry" | "submission";
  isSubmitter?: boolean;
  isReviewer?: boolean;
  submissionOrigin?: "internal" | "external";
}

/**
 * Deterministically evaluates whether a session holds an explicit permission action in a given context.
 */
export function hasPermission(
  session: AuthenticatedSession,
  action: PermissionAction,
  context: PermissionContext = {}
): boolean {
  // Invariant 1: Inactive or suspended accounts have zero permissions
  if (session.profile.status !== "active") {
    return false;
  }

  // Invariant 2: Cross-company access is strictly denied
  if (context.targetCompanyId && context.targetCompanyId !== session.profile.companyId) {
    return false;
  }

  const role = session.profile.role as UserRole;
  const isFounder = role === "founder";
  const isAdmin = role === "admin";
  const isPrivilegedOrgRole = isFounder || isAdmin;

  switch (action) {
    case "view_organization":
      // All active members of the organization can view the organization workspace
      return true;

    case "manage_organization":
      // Only Founders and Admins can manage organization settings and governance
      return isPrivilegedOrgRole;

    case "view_venture":
      // External collaborators can only view explicitly authorized ventures
      if (role === "collaborator") {
        return context.ventureRole !== null && context.ventureRole !== undefined;
      }
      // Founders, admins, managers, members, and viewers can view company ventures
      return true;

    case "manage_venture":
      // Founders, admins, or the assigned Venture Lead
      return isPrivilegedOrgRole || context.ventureRole === "lead";

    case "manage_venture_membership":
      // Founders, admins, or the assigned Venture Lead
      return isPrivilegedOrgRole || context.ventureRole === "lead";

    case "view_project":
      // Private projects require membership or founder/admin authority
      if (context.resourceVisibility === "private") {
        return (
          isPrivilegedOrgRole ||
          context.isProjectOwner === true ||
          context.projectRole !== null && context.projectRole !== undefined
        );
      }
      return true;

    case "manage_project":
      // Founders, admins, or project owner/manager
      return (
        isPrivilegedOrgRole ||
        context.isProjectOwner === true ||
        context.projectRole === "owner" ||
        context.projectRole === "manager"
      );

    case "create_or_assign_work":
      // Viewers and external collaborators cannot create or assign work unless granted contributor role
      if (role === "viewer" || role === "collaborator") {
        return (
          context.projectRole === "contributor" ||
          context.projectRole === "manager" ||
          context.projectRole === "owner"
        );
      }
      // Members, managers, and founders can create work within accessible projects
      return (
        isPrivilegedOrgRole ||
        context.isProjectOwner === true ||
        context.projectRole === "owner" ||
        context.projectRole === "manager" ||
        context.projectRole === "contributor" ||
        // If no explicit project role specified, general active member has default contributor privileges
        context.projectRole === undefined
      );

    case "view_confidential_resource":
      // CRITICAL PRIVACY INVARIANT:
      // Private entries are readable ONLY by their original author.
      // Neither founder nor admin status grants permission to read private notes.
      if (context.resourceVisibility === "private") {
        return context.resourceAuthorId === session.authUserId;
      }
      return true;

    case "create_or_approve_decision":
      // Approving decisions: Founders, Admins, or the owner of the parent project
      return isPrivilegedOrgRole || context.isProjectOwner === true;

    case "manage_integrations":
      // Organization Founders and Admins only
      return isPrivilegedOrgRole;

    case "export_or_delete_records":
      if (context.entityType === "entry") {
        // Entries can be deleted ONLY by their author
        return context.resourceAuthorId === session.authUserId;
      }
      if (context.entityType === "project") {
        // Projects can be deleted by project owner or founder
        return isFounder || context.isProjectOwner === true;
      }
      if (context.entityType === "venture") {
        // Ventures can be deleted by founders only
        return isFounder;
      }
      return isFounder;

    case "create_submission":
      // External creators can only create external submissions
      if (role === "creator") {
        return context.submissionOrigin !== "internal";
      }
      // Internal Crab personnel can submit internal or external opportunities
      return ["founder", "admin", "manager", "member"].includes(role);

    case "view_submission":
      // Privileged org roles can view all submissions in company
      if (isPrivilegedOrgRole) return true;
      // Submitter can always view their own submission
      if (context.isSubmitter === true) return true;
      // Assigned reviewer can view the submission
      if (context.isReviewer === true) return true;
      // Internal team members can view internal opportunities (never external creator submissions)
      if (context.submissionOrigin === "internal") {
        return ["manager", "member"].includes(role);
      }
      // External creators and unassigned members cannot view
      return false;

    case "review_submission":
      // Founders, Admins, Managers, or the explicitly assigned Reviewer
      return isPrivilegedOrgRole || role === "manager" || context.isReviewer === true;

    case "convert_submission":
      // Converting to a venture requires Founder or Admin authority
      if (context.entityType === "venture") {
        return isPrivilegedOrgRole;
      }
      // Converting to a project allows Founder, Admin, or Manager
      // Regular members cannot convert submissions even if assigned as reviewer
      return isPrivilegedOrgRole || role === "manager";

    default:
      return false;
  }
}
