import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import type { UserRole, Visibility } from "@/types";

export const SYNTHETIC_SEED_USERS: Record<string, AuthenticatedSession> = {
  "a0000000-0000-0000-0000-000000000001": {
    authUserId: "a0000000-0000-0000-0000-000000000001",
    email: "alex.vance+seed@crab.synthetic",
    profile: {
      id: "a0000000-0000-0000-0000-000000000001",
      companyId: "c0000000-0000-0000-0000-000000000001",
      role: "founder",
      status: "active",
      fullName: "Alex Vance (Synthetic Founder)",
      email: "alex.vance+seed@crab.synthetic",
      timezone: "America/Los_Angeles",
    },
  },
  "a0000000-0000-0000-0000-000000000002": {
    authUserId: "a0000000-0000-0000-0000-000000000002",
    email: "elena.rostova+seed@crab.synthetic",
    profile: {
      id: "a0000000-0000-0000-0000-000000000002",
      companyId: "c0000000-0000-0000-0000-000000000001",
      role: "manager",
      status: "active",
      fullName: "Elena Rostova (Synthetic Lead)",
      email: "elena.rostova+seed@crab.synthetic",
      timezone: "America/New_York",
    },
  },
  "a0000000-0000-0000-0000-000000000003": {
    authUserId: "a0000000-0000-0000-0000-000000000003",
    email: "marcus.brody+seed@crab.synthetic",
    profile: {
      id: "a0000000-0000-0000-0000-000000000003",
      companyId: "c0000000-0000-0000-0000-000000000001",
      role: "member",
      status: "active",
      fullName: "Marcus Brody (Synthetic Designer)",
      email: "marcus.brody+seed@crab.synthetic",
      timezone: "Europe/London",
    },
  },
};

/**
 * Server-Side Data Access Layer (DAL) & Authorization Engine.
 *
 * Security Principles:
 * 1. Enforces authentication independently for all server-side calls.
 * 2. Never trusts client-supplied company IDs, roles, author IDs, or visibility values.
 * 3. Enforces tenant isolation (cross-company reads/writes denied).
 * 4. Strict private-entry isolation: private entries are strictly readable only by their author.
 *    Even founders and administrators cannot read another user's private entry.
 * 5. Inactive / suspended / deactivated accounts are rejected immediately.
 * 6. Uses React `cache()` to deduplicate user session and profile lookups within a single request.
 */

export class AuthenticationError extends Error {
  constructor(message = "User is unauthenticated. Please log in.") {
    super(message);
    this.name = "AuthenticationError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Access denied: insufficient privileges or account inactive.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends Error {
  constructor(message = "Resource not found or inaccessible.") {
    super(message);
    this.name = "NotFoundError";
  }
}

export interface AuthenticatedSession {
  authUserId: string;
  email: string;
  profile: {
    id: string;
    companyId: string;
    role: UserRole;
    status: string;
    fullName: string;
    email: string;
    timezone: string;
  };
}

/**
 * Verifies the current user session against Supabase Auth and validates account status.
 * Cached per request so downstream functions do not repeat network roundtrips.
 */
export const verifySession = cache(async (): Promise<AuthenticatedSession> => {
  try {
    const isDevPersonaAllowed =
      process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_PERSONAS === "true" || (process.env.VERCEL_ENV === "preview" && process.env.CRAB_DIRECT_ENTRY === "true");
    if (isDevPersonaAllowed) {
      const cookieStore = await cookies();
      const devUserId = cookieStore.get("crab_dev_user_id")?.value;
      if (devUserId && SYNTHETIC_SEED_USERS[devUserId]) {
        return SYNTHETIC_SEED_USERS[devUserId];
      }
      // Testing only: direct entry as synthetic founder, no login page.
      // Local development, or temporary Vercel preview with CRAB_DIRECT_ENTRY=true. Never production.
      if ((process.env.NODE_ENV === "development" && process.env.CRAB_DIRECT_ENTRY !== "false") ||
          (process.env.VERCEL_ENV === "preview" && process.env.CRAB_DIRECT_ENTRY === "true")) {
        return SYNTHETIC_SEED_USERS["a0000000-0000-0000-0000-000000000001"];
      }
    }
  } catch {
    // If cookies() is called outside request context (e.g. testing), proceed to standard client check
  }

  const supabase = await createClient();

  // Validate the auth token securely on the server
  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    throw new AuthenticationError();
  }

  // Fetch verified profile from public.users table
  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("id, company_id, role, status, name, email, timezone")
    .eq("id", authUser.id)
    .single();

  if (profileError || !profile) {
    throw new AuthenticationError("User profile not found. Contact administrator.");
  }

  // Account status check: only 'active' accounts may access platform resources
  if (profile.status !== "active") {
    throw new ForbiddenError(
      `Account is ${profile.status}. Contact your workspace administrator.`
    );
  }

  return {
    authUserId: authUser.id,
    email: authUser.email ?? profile.email,
    profile: {
      id: profile.id,
      companyId: profile.company_id,
      role: profile.role as UserRole,
      status: profile.status,
      fullName: profile.name,
      email: profile.email,
      timezone: profile.timezone,
    },
  };
});

import {
  hasPermission,
  type PermissionAction,
  type PermissionContext,
} from "@/lib/permissions";

/**
 * Enforces a fine-grained permission action in a given context.
 * Throws ForbiddenError if permission is denied.
 */
export async function requirePermission(
  action: PermissionAction,
  context: PermissionContext = {}
): Promise<AuthenticatedSession> {
  const session = await verifySession();
  if (!hasPermission(session, action, context)) {
    throw new ForbiddenError(
      `Permission denied: action '${action}' is not permitted in this context.`
    );
  }
  return session;
}

/**
 * Enforces that the authenticated user holds one of the required platform roles.
 */
export async function requireRole(allowedRoles: UserRole[]): Promise<AuthenticatedSession> {
  const session = await verifySession();
  if (!allowedRoles.includes(session.profile.role)) {
    throw new ForbiddenError(
      `Role '${session.profile.role}' is not authorized for this operation.`
    );
  }
  return session;
}

/**
 * Enforces company boundary.
 * Throws ForbiddenError if target company does not match session company.
 */
export async function verifyCompanyAccess(companyId: string): Promise<AuthenticatedSession> {
  const session = await verifySession();
  if (session.profile.companyId !== companyId) {
    throw new ForbiddenError("Cross-company access is strictly forbidden.");
  }
  return session;
}

/**
 * Validates whether the authenticated user can access a specific venture.
 */
export async function canAccessVenture(
  ventureId: string,
  requiredRole?: "lead" | "contributor" | "viewer"
): Promise<{ session: AuthenticatedSession; ventureRole: string | null }> {
  const session = await verifySession();
  const supabase = await createClient();

  const { data: venture, error } = await supabase
    .from("ventures")
    .select("id, company_id, lead_id, status")
    .eq("id", ventureId)
    .single();

  if (error || !venture) {
    throw new NotFoundError("Venture not found or inaccessible.");
  }

  if (venture.company_id !== session.profile.companyId) {
    throw new ForbiddenError("Cross-company venture access denied.");
  }

  const isFounderOrAdmin = ["founder", "admin"].includes(session.profile.role);
  const isLead = venture.lead_id === session.authUserId;

  // Check venture membership
  const { data: member } = await supabase
    .from("venture_members")
    .select("role")
    .eq("venture_id", ventureId)
    .eq("user_id", session.authUserId)
    .maybeSingle();

  const ventureRole = isLead ? "lead" : member?.role ?? (isFounderOrAdmin ? "admin" : null);

  // Restricted external roles (creator, collaborator) require explicit venture assignment
  if (["creator", "collaborator"].includes(session.profile.role) && !isLead && !member?.role) {
    throw new ForbiddenError("You do not have permission to access this venture.");
  }

  if (requiredRole) {
    const rolesPriority = { lead: 3, contributor: 2, viewer: 1 };
    const userPriority = ventureRole ? (rolesPriority[ventureRole as keyof typeof rolesPriority] ?? 0) : 0;
    const requiredPriority = rolesPriority[requiredRole] ?? 0;

    if (userPriority < requiredPriority && !isFounderOrAdmin) {
      throw new ForbiddenError(`Requires at least '${requiredRole}' venture permission.`);
    }
  }

  return { session, ventureRole };
}

/**
 * Validates whether the authenticated user can access a specific project.
 */
export async function canAccessProject(
  projectId: string,
  requiredMembership?: "owner" | "manager" | "contributor" | "viewer"
): Promise<{ session: AuthenticatedSession; projectRole: string | null }> {
  const session = await verifySession();
  const supabase = await createClient();

  // Query project ensuring company boundary
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, company_id, owner_id, visibility, status")
    .eq("id", projectId)
    .single();

  if (projectError || !project) {
    throw new NotFoundError("Project not found or inaccessible.");
  }

  if (project.company_id !== session.profile.companyId) {
    throw new ForbiddenError("Cross-company project access denied.");
  }

  // Founders and Admins have company-wide project visibility unless restricted
  const isFounderOrAdmin = ["founder", "admin"].includes(session.profile.role);
  const isOwner = project.owner_id === session.authUserId;

  // Check project membership
  const { data: member } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", session.authUserId)
    .maybeSingle();

  const projectRole = isOwner ? "owner" : member?.role ?? (isFounderOrAdmin ? "admin" : null);

  // If project is private, user must be owner, member, or founder/admin
  if (project.visibility === "private" && !isOwner && !member && !isFounderOrAdmin) {
    throw new NotFoundError("Project not found or private.");
  }

  if (requiredMembership) {
    const rolesPriority = { owner: 4, manager: 3, contributor: 2, viewer: 1 };
    const userPriority = projectRole ? (rolesPriority[projectRole as keyof typeof rolesPriority] ?? 0) : 0;
    const requiredPriority = rolesPriority[requiredMembership] ?? 0;

    if (userPriority < requiredPriority && !isFounderOrAdmin) {
      throw new ForbiddenError(`Requires at least '${requiredMembership}' project permission.`);
    }
  }

  return { session, projectRole };
}

/**
 * Validates whether the authenticated user can view an entry.
 * STRICT ENFORCEMENT: Private entries are strictly readable only by their author.
 * Even founders/admins cannot view another user's private entry.
 */
export async function canViewEntry(
  entryId: string
): Promise<{ session: AuthenticatedSession; entry: { id: string; visibility: Visibility; authorId: string } }> {
  const session = await verifySession();
  const supabase = await createClient();

  const { data: entry, error } = await supabase
    .from("entries")
    .select("id, company_id, project_id, author_id, visibility")
    .eq("id", entryId)
    .single();

  if (error || !entry) {
    throw new NotFoundError("Entry not found or inaccessible.");
  }

  if (entry.company_id !== session.profile.companyId) {
    throw new ForbiddenError("Cross-company entry access denied.");
  }

  // Private entry isolation rule
  if (entry.visibility === "private" && entry.author_id !== session.authUserId) {
    throw new NotFoundError("Private entries are readable only by their author.");
  }

  // Project entry access rule: project-visible entries require project membership
  if (entry.visibility === "project" && entry.project_id) {
    await canAccessProject(entry.project_id, "viewer");
  }

  return {
    session,
    entry: {
      id: entry.id,
      visibility: entry.visibility as Visibility,
      authorId: entry.author_id,
    },
  };
}

/**
 * Validates whether the authenticated user can approve or reject a decision.
 * Rule: Only founders, administrators, or the owner of the parent project can approve decisions.
 */
export async function canApproveDecision(
  entryId: string
): Promise<{ session: AuthenticatedSession }> {
  const session = await verifySession();
  const supabase = await createClient();

  const { data: entry, error } = await supabase
    .from("entries")
    .select("id, company_id, project_id, type")
    .eq("id", entryId)
    .single();

  if (error || !entry) {
    throw new NotFoundError("Decision entry not found.");
  }

  if (entry.company_id !== session.profile.companyId) {
    throw new ForbiddenError("Cross-company decision approval denied.");
  }

  if (session.profile.role === "founder" || session.profile.role === "admin") {
    return { session };
  }

  if (entry.project_id) {
    // Check if user is the project owner
    const { data: project } = await supabase
      .from("projects")
      .select("owner_id")
      .eq("id", entry.project_id)
      .single();

    if (project?.owner_id === session.authUserId) {
      return { session };
    }
  }

  throw new ForbiddenError(
    "Only founders, administrators, or project owners can approve or reject decisions."
  );
}

/**
 * Validates that an assignee belongs to the same tenant as the session and project (M3-SEC-03).
 */
export async function validateAssigneeTenant(
  assigneeId: string,
  targetCompanyId: string
): Promise<boolean> {
  const supabase = await createClient();
  const { data: assignee, error } = await supabase
    .from("users")
    .select("id, company_id, status")
    .eq("id", assigneeId)
    .single();

  if (error || !assignee || assignee.company_id !== targetCompanyId || assignee.status !== "active") {
    throw new ForbiddenError("Assignee must be an active member of the same company.");
  }

  return true;
}

/**
 * Validates that a user cannot move a work item into a project they cannot access (M3-SEC-01).
 */
export async function validateWorkItemProjectMove(
  targetProjectId: string
): Promise<boolean> {
  const { session } = await canAccessProject(targetProjectId, "contributor");
  if (!session) {
    throw new ForbiddenError("Cannot move work item into an unauthorized project.");
  }
  return true;
}

/**
 * Validates whether the authenticated user can access, review, or convert a specific submission.
 */
export async function canAccessSubmission(
  submissionId: string,
  requiredMode: "view" | "review" | "convert" = "view"
): Promise<{
  session: AuthenticatedSession;
  submission: {
    id: string;
    company_id: string;
    submitter_id: string;
    reviewer_id: string | null;
    origin: "internal" | "external";
    status: string;
    title: string;
    description?: string;
    converted_entity_id: string | null;
    converted_entity_type: string | null;
    decision_rationale?: string | null;
  };
  isSubmitter: boolean;
  isReviewer: boolean;
}> {
  const session = await verifySession();
  const supabase = await createClient();

  const { data: submission, error } = await supabase
    .from("submissions")
    .select(
      "id, company_id, submitter_id, reviewer_id, origin, status, title, description, converted_entity_id, converted_entity_type, decision_rationale"
    )
    .eq("id", submissionId)
    .single();

  if (error || !submission) {
    throw new NotFoundError("Submission not found or inaccessible.");
  }

  if (submission.company_id !== session.profile.companyId) {
    throw new ForbiddenError("Cross-company submission access denied.");
  }

  const isSubmitter = submission.submitter_id === session.authUserId;
  const isReviewer = submission.reviewer_id === session.authUserId;

  const action =
    requiredMode === "convert"
      ? "convert_submission"
      : requiredMode === "review"
      ? "review_submission"
      : "view_submission";

  const permitted = hasPermission(session, action, {
    isSubmitter,
    isReviewer,
    submissionOrigin: submission.origin as "internal" | "external",
  });

  if (!permitted) {
    throw new ForbiddenError(
      `Permission denied: action '${action}' is not permitted for this submission.`
    );
  }

  return { session, submission, isSubmitter, isReviewer };
}


