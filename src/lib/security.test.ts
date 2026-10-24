import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock server-only package in Vitest test runner
vi.mock("server-only", () => ({}));

import {
  verifySession,
  requireRole,
  verifyCompanyAccess,
  canViewEntry,
  canApproveDecision,
  canAccessProject,
  validateAssigneeTenant,
  validateWorkItemProjectMove,
  AuthenticationError,
  ForbiddenError,
  NotFoundError,
} from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

// Mock the server-side supabase client factory
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

describe("Milestone 3 — Server Authorization & DAL Security Verification", () => {
  const mockAuthUser = {
    id: "user-marcus",
    email: "marcus@company-alpha.com",
  };

  const mockActiveProfile = {
    id: "user-marcus",
    company_id: "company-alpha",
    role: "member",
    status: "active",
    name: "Marcus Brody",
    email: "marcus@company-alpha.com",
    timezone: "Europe/London",
  };

  type MockSupabaseClient = {
    auth: {
      getUser: ReturnType<typeof vi.fn>;
    };
    from: ReturnType<typeof vi.fn>;
  };

  let mockSupabase: MockSupabaseClient;

  beforeEach(() => {
    vi.clearAllMocks();

    mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: mockAuthUser },
          error: null,
        }),
      },
      from: vi.fn(),
    };

    vi.mocked(createClient).mockResolvedValue(
      mockSupabase as unknown as Awaited<ReturnType<typeof createClient>>
    );
  });

  describe("Vector 1 & 9: Authentication & Account Status Enforcement", () => {
    it("Vector 1: rejects unauthenticated requests with AuthenticationError", async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: new Error("JWT expired"),
      });

      await expect(verifySession()).rejects.toThrow(AuthenticationError);
    });

    it("Vector 9: blocks deactivated or suspended accounts with ForbiddenError", async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: { ...mockActiveProfile, status: "deactivated" },
              error: null,
            }),
          }),
        }),
      });

      await expect(verifySession()).rejects.toThrow(ForbiddenError);
    });

    it("Vector 9: blocks invited / unapproved accounts with ForbiddenError", async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: { ...mockActiveProfile, status: "invited" },
              error: null,
            }),
          }),
        }),
      });

      await expect(verifySession()).rejects.toThrow(ForbiddenError);
    });
  });

  describe("Vector 2: Multi-Tenant Isolation (Cross-Company Boundaries)", () => {
    it("denies access to resources from a different company", async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockActiveProfile,
              error: null,
            }),
          }),
        }),
      });

      await expect(
        verifyCompanyAccess("company-beta")
      ).rejects.toThrow(ForbiddenError);
    });

    it("permits access when companyId matches authenticated tenant context", async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockActiveProfile,
              error: null,
            }),
          }),
        }),
      });

      const session = await verifyCompanyAccess("company-alpha");
      expect(session.profile.companyId).toBe("company-alpha");
    });
  });

  describe("Vector 4: Private Entry Isolation (Strict Author Boundary)", () => {
    it("strictly forbids founders/admins from reading another user's private entry", async () => {
      // Authenticate as Founder
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: { id: "founder-elena", email: "elena@company-alpha.com" } },
        error: null,
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: { ...mockActiveProfile, id: "founder-elena", role: "founder" },
              error: null,
            }),
          }),
        }),
      });

      // Entry belongs to Marcus (private note)
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "entry-private-1",
                company_id: "company-alpha",
                project_id: "project-1",
                author_id: "user-marcus", // authored by Marcus, not Elena
                visibility: "private",
              },
              error: null,
            }),
          }),
        }),
      });

      await expect(canViewEntry("entry-private-1")).rejects.toThrow(NotFoundError);
    });

    it("permits the author to read their own private entry", async () => {
      // Authenticate as Marcus
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockActiveProfile,
              error: null,
            }),
          }),
        }),
      });

      // Entry authored by Marcus
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "entry-private-1",
                company_id: "company-alpha",
                project_id: "project-1",
                author_id: "user-marcus",
                visibility: "private",
              },
              error: null,
            }),
          }),
        }),
      });

      const result = await canViewEntry("entry-private-1");
      expect(result.entry.id).toBe("entry-private-1");
      expect(result.entry.authorId).toBe("user-marcus");
    });
  });

  describe("Vector 5 & 8: Privilege Escalation & Decision Authorization", () => {
    it("Vector 5: requireRole rejects members when founder or admin is required", async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockActiveProfile, // role: 'member'
              error: null,
            }),
          }),
        }),
      });

      await expect(requireRole(["founder", "admin"])).rejects.toThrow(ForbiddenError);
    });

    it("Vector 8: denies decision approval by ordinary members who do not own the parent project", async () => {
      // Authenticate as Marcus (member)
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockActiveProfile,
              error: null,
            }),
          }),
        }),
      });

      // Decision entry for project owned by Elena
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "decision-entry-1",
                company_id: "company-alpha",
                project_id: "project-1",
                type: "decision",
              },
              error: null,
            }),
          }),
        }),
      });

      // Parent project owned by Elena
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: { owner_id: "founder-elena" },
              error: null,
            }),
          }),
        }),
      });

      await expect(canApproveDecision("decision-entry-1")).rejects.toThrow(ForbiddenError);
    });

    it("Vector 8: permits decision approval by founders", async () => {
      // Authenticate as Founder
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: { ...mockActiveProfile, role: "founder" },
              error: null,
            }),
          }),
        }),
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "decision-entry-1",
                company_id: "company-alpha",
                project_id: "project-1",
                type: "decision",
              },
              error: null,
            }),
          }),
        }),
      });

      const result = await canApproveDecision("decision-entry-1");
      expect(result.session.profile.role).toBe("founder");
    });
  });

  describe("Vector 3 & 10: Project Boundaries & Foreign Key Protection", () => {
    it("denies access to cross-company projects", async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockActiveProfile,
              error: null,
            }),
          }),
        }),
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "project-beta",
                company_id: "company-beta", // Foreign company!
                owner_id: "user-beta",
                visibility: "company",
                status: "active",
              },
              error: null,
            }),
          }),
        }),
      });

      await expect(canAccessProject("project-beta")).rejects.toThrow(ForbiddenError);
    });
  });

  describe("Remediation Regressions (Stage B Verification)", () => {
    it("M3-SEC-01: denies moving a work item into an unauthorized project", async () => {
      // Mock session for user
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockActiveProfile,
              error: null,
            }),
          }),
        }),
      });

      // Target project is private and owned by someone else; user has no membership
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "project-restricted",
                company_id: "company-alpha",
                owner_id: "founder-elena",
                visibility: "private",
                status: "active",
              },
              error: null,
            }),
          }),
        }),
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              maybeSingle: vi.fn().mockResolvedValueOnce({
                data: null,
                error: null,
              }),
            }),
          }),
        }),
      });

      await expect(validateWorkItemProjectMove("project-restricted")).rejects.toThrow(NotFoundError);
    });

    it("M3-SEC-03: rejects assigning a work item to a user in a different company", async () => {
      // Lookup user in different company
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "user-beta-foreign",
                company_id: "company-beta", // different company!
                status: "active",
              },
              error: null,
            }),
          }),
        }),
      });

      await expect(
        validateAssigneeTenant("user-beta-foreign", "company-alpha")
      ).rejects.toThrow(ForbiddenError);
    });

    it("M3-SEC-03: rejects assigning a work item to an inactive or suspended user", async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "user-suspended",
                company_id: "company-alpha",
                status: "suspended", // not active!
              },
              error: null,
            }),
          }),
        }),
      });

      await expect(
        validateAssigneeTenant("user-suspended", "company-alpha")
      ).rejects.toThrow(ForbiddenError);
    });
  });
});

