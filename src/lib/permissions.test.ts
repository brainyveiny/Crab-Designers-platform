import { describe, it, expect, vi } from "vitest";
import { hasPermission } from "@/lib/permissions";
import type { AuthenticatedSession } from "@/lib/dal";
import type { UserRole } from "@/types";

vi.mock("server-only", () => ({}));

describe("Crab Designer Platform — Stage 1 Permissions & Scoped RBAC Engine Tests", () => {
  const companyA = "company-alpha-1111";
  const companyB = "company-beta-2222";

  function createTestSession(
    role: UserRole,
    userId = "user-123",
    companyId = companyA,
    status = "active"
  ): AuthenticatedSession {
    return {
      authUserId: userId,
      email: `${userId}@crab.inc`,
      profile: {
        id: userId,
        companyId,
        role,
        status,
        fullName: `Test ${role}`,
        email: `${userId}@crab.inc`,
        timezone: "America/Los_Angeles",
      },
    };
  }

  describe("1. Multi-Tenant Isolation", () => {
    it("strictly rejects any operation targeting another organization", () => {
      const founderSession = createTestSession("founder", "founder-1", companyA);

      // Attempting to access company B
      const canViewOrgB = hasPermission(founderSession, "view_organization", {
        targetCompanyId: companyB,
      });
      expect(canViewOrgB).toBe(false);

      const canManageOrgB = hasPermission(founderSession, "manage_organization", {
        targetCompanyId: companyB,
      });
      expect(canManageOrgB).toBe(false);
    });

    it("allows operations within the authenticated user's organization", () => {
      const founderSession = createTestSession("founder", "founder-1", companyA);

      const canViewOrgA = hasPermission(founderSession, "view_organization", {
        targetCompanyId: companyA,
      });
      expect(canViewOrgA).toBe(true);

      const canManageOrgA = hasPermission(founderSession, "manage_organization", {
        targetCompanyId: companyA,
      });
      expect(canManageOrgA).toBe(true);
    });
  });

  describe("2. Account Status & Inactive Safeguards", () => {
    it("denies all operations if user account is suspended or deactivated", () => {
      const suspendedFounder = createTestSession("founder", "founder-sus", companyA, "suspended");
      const deactivatedMember = createTestSession("member", "member-deact", companyA, "deactivated");

      expect(hasPermission(suspendedFounder, "view_organization")).toBe(false);
      expect(hasPermission(suspendedFounder, "manage_organization")).toBe(false);
      expect(hasPermission(deactivatedMember, "view_project")).toBe(false);
      expect(hasPermission(deactivatedMember, "create_or_assign_work")).toBe(false);
    });
  });

  describe("3. Organization Roles & Governance", () => {
    it("allows only Founders and Admins to manage organization settings and governance", () => {
      const founder = createTestSession("founder");
      const admin = createTestSession("admin");
      const manager = createTestSession("manager");
      const member = createTestSession("member");
      const viewer = createTestSession("viewer");

      expect(hasPermission(founder, "manage_organization")).toBe(true);
      expect(hasPermission(admin, "manage_organization")).toBe(true);
      expect(hasPermission(manager, "manage_organization")).toBe(false);
      expect(hasPermission(member, "manage_organization")).toBe(false);
      expect(hasPermission(viewer, "manage_organization")).toBe(false);
    });

    it("allows only Founders and Admins to manage integrations", () => {
      const founder = createTestSession("founder");
      const admin = createTestSession("admin");
      const member = createTestSession("member");

      expect(hasPermission(founder, "manage_integrations")).toBe(true);
      expect(hasPermission(admin, "manage_integrations")).toBe(true);
      expect(hasPermission(member, "manage_integrations")).toBe(false);
    });
  });

  describe("4. Venture-Level RBAC & Scoped Grants", () => {
    it("allows Venture Lead to manage their assigned venture, but denies other members", () => {
      const memberSession = createTestSession("member", "user-lead-1");

      // Context with ventureRole: 'lead'
      const canManageOwnVenture = hasPermission(memberSession, "manage_venture", {
        ventureId: "venture-100",
        ventureRole: "lead",
      });
      expect(canManageOwnVenture).toBe(true);

      // Context without lead role (ordinary contributor or viewer on venture-200)
      const canManageOtherVenture = hasPermission(memberSession, "manage_venture", {
        ventureId: "venture-200",
        ventureRole: "contributor",
      });
      expect(canManageOtherVenture).toBe(false);
    });

    it("allows Venture Lead to manage venture membership", () => {
      const memberSession = createTestSession("member", "user-lead-1");

      expect(
        hasPermission(memberSession, "manage_venture_membership", {
          ventureId: "venture-100",
          ventureRole: "lead",
        })
      ).toBe(true);

      expect(
        hasPermission(memberSession, "manage_venture_membership", {
          ventureId: "venture-100",
          ventureRole: "contributor",
        })
      ).toBe(false);
    });

    it("allows Founders and Admins to manage any venture in the company", () => {
      const founder = createTestSession("founder");
      const admin = createTestSession("admin");

      expect(hasPermission(founder, "manage_venture", { ventureId: "venture-999" })).toBe(true);
      expect(hasPermission(admin, "manage_venture", { ventureId: "venture-999" })).toBe(true);
      expect(
        hasPermission(founder, "manage_venture_membership", { ventureId: "venture-999" })
      ).toBe(true);
    });
  });

  describe("5. Project-Level Scope & Execution", () => {
    it("allows Project Managers and Owners to manage project", () => {
      const member = createTestSession("member", "pm-user");

      expect(
        hasPermission(member, "manage_project", {
          projectId: "prj-1",
          projectRole: "manager",
        })
      ).toBe(true);

      expect(
        hasPermission(member, "manage_project", {
          projectId: "prj-1",
          projectRole: "owner",
        })
      ).toBe(true);

      expect(
        hasPermission(member, "manage_project", {
          projectId: "prj-1",
          projectRole: "contributor",
        })
      ).toBe(false);
    });

    it("restricts Viewers and External Collaborators from creating work unless granted contributor role", () => {
      const viewer = createTestSession("viewer");
      const collaborator = createTestSession("collaborator");

      // By default, viewers cannot create work
      expect(hasPermission(viewer, "create_or_assign_work")).toBe(false);
      expect(hasPermission(collaborator, "create_or_assign_work")).toBe(false);

      // If explicitly added as contributor to project
      expect(
        hasPermission(viewer, "create_or_assign_work", {
          projectId: "prj-1",
          projectRole: "contributor",
        })
      ).toBe(true);
    });
  });

  describe("6. Strict Private Resource Isolation", () => {
    it("allows author to view their own private note", () => {
      const author = createTestSession("member", "author-01");

      const canView = hasPermission(author, "view_confidential_resource", {
        resourceVisibility: "private",
        resourceAuthorId: "author-01",
      });
      expect(canView).toBe(true);
    });

    it("STRICT INVARIANT: denies Founders and Admins from reading another user's private note", () => {
      const founder = createTestSession("founder", "founder-01");
      const admin = createTestSession("admin", "admin-01");

      const founderCanView = hasPermission(founder, "view_confidential_resource", {
        resourceVisibility: "private",
        resourceAuthorId: "employee-99", // Note belongs to someone else
      });
      expect(founderCanView).toBe(false);

      const adminCanView = hasPermission(admin, "view_confidential_resource", {
        resourceVisibility: "private",
        resourceAuthorId: "employee-99",
      });
      expect(adminCanView).toBe(false);
    });

    it("allows company members to read public or company-visible resources", () => {
      const member = createTestSession("member", "member-01");

      const canViewCompany = hasPermission(member, "view_confidential_resource", {
        resourceVisibility: "company",
        resourceAuthorId: "someone-else",
      });
      expect(canViewCompany).toBe(true);
    });
  });

  describe("7. Decision Approvals", () => {
    it("allows Founders, Admins, or parent Project Owner to approve decisions", () => {
      const founder = createTestSession("founder");
      const member = createTestSession("member", "project-lead");

      // Founder can approve
      expect(hasPermission(founder, "create_or_approve_decision")).toBe(true);

      // Member who is the project owner can approve
      expect(
        hasPermission(member, "create_or_approve_decision", {
          isProjectOwner: true,
        })
      ).toBe(true);

      // Ordinary member who is not project owner cannot approve
      expect(
        hasPermission(member, "create_or_approve_decision", {
          isProjectOwner: false,
        })
      ).toBe(false);
    });
  });

  describe("8. Deletion Authority & Safety", () => {
    it("permits entry deletion strictly to the author", () => {
      const author = createTestSession("member", "author-1");
      const nonAuthorFounder = createTestSession("founder", "founder-1");

      expect(
        hasPermission(author, "export_or_delete_records", {
          entityType: "entry",
          resourceAuthorId: "author-1",
        })
      ).toBe(true);

      expect(
        hasPermission(nonAuthorFounder, "export_or_delete_records", {
          entityType: "entry",
          resourceAuthorId: "author-1",
        })
      ).toBe(false);
    });

    it("permits venture deletion only to founders", () => {
      const founder = createTestSession("founder");
      const admin = createTestSession("admin");
      const member = createTestSession("member");

      expect(hasPermission(founder, "export_or_delete_records", { entityType: "venture" })).toBe(true);
      expect(hasPermission(admin, "export_or_delete_records", { entityType: "venture" })).toBe(false);
      expect(hasPermission(member, "export_or_delete_records", { entityType: "venture" })).toBe(false);
    });
  });
});
