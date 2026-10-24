import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { getVentures } from "@/lib/server/ventures";
import { getProjects, createProject } from "@/lib/server/projects";
import {
  inviteMemberAction,
  revokeInvitationAction,
  updateMemberRoleAction,
  setMemberStatusAction,
  removeMemberAction,
  getVenturesAction,
} from "@/app/settings/actions";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

describe("Crab Designer Platform — Stage 2 Shared Application Foundation Tests", () => {
  const companyCrab = "11111111-1111-4111-8111-111111111111";
  const ventureStudio = "22222222-2222-4222-8222-222222222222";
  const ventureLabs = "33333333-3333-4333-8333-333333333333";

  const mockAdminUser = {
    id: "44444444-4444-4444-8444-444444444444",
    email: "admin@crab.inc",
  };

  const mockAdminProfile = {
    id: "44444444-4444-4444-8444-444444444444",
    company_id: companyCrab,
    role: "admin",
    status: "active",
    name: "Admin User",
    email: "admin@crab.inc",
    timezone: "UTC",
  };

  const mockCollaboratorUser = {
    id: "55555555-5555-4555-8555-555555555555",
    email: "partner@external.com",
  };

  const mockCollaboratorProfile = {
    id: "55555555-5555-4555-8555-555555555555",
    company_id: companyCrab,
    role: "collaborator",
    status: "active",
    name: "External Partner",
    email: "partner@external.com",
    timezone: "UTC",
  };

  let mockSupabase: {
    auth: { getUser: ReturnType<typeof vi.fn> };
    from: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: mockAdminUser },
          error: null,
        }),
      },
      from: vi.fn(),
    };

    (createClient as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockSupabase);
  });

  describe("Venture Scoping & Collaborator Isolation", () => {
    it("collaborator only retrieves ventures they are explicitly assigned to", async () => {
      // Setup collaborator session
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: mockCollaboratorUser },
        error: null,
      });

      // User profile lookup
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockCollaboratorProfile,
              error: null,
            }),
          }),
        }),
      });

      // 1. Fetch all company ventures from database
      const allVentures = [
        {
          id: ventureStudio,
          company_id: companyCrab,
          name: "Venture Studio",
          slug: "venture-studio",
          status: "building",
          lead_id: "other-user",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: ventureLabs,
          company_id: companyCrab,
          name: "Venture Labs",
          slug: "venture-labs",
          status: "discovery",
          lead_id: "other-user",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ];

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            order: vi.fn().mockResolvedValueOnce({
              data: allVentures,
              error: null,
            }),
          }),
        }),
      });

      // 2. Fetch collaborator's venture memberships (only assigned to ventureStudio)
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockResolvedValueOnce({
            data: [{ venture_id: ventureStudio }],
            error: null,
          }),
        }),
      });

      // 3. Count active projects
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            not: vi.fn().mockResolvedValueOnce({
              data: [{ venture_id: ventureStudio }],
              error: null,
            }),
          }),
        }),
      });

      const ventures = await getVentures();

      expect(ventures).toHaveLength(1);
      expect(ventures[0].id).toBe(ventureStudio);
      expect(ventures[0].name).toBe("Venture Studio");
    });
  });

  describe("Project Scoping & Venture Filtering", () => {
    it("getProjects filters projects by ventureId", async () => {
      // User profile lookup
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      const mockProjects = [
        {
          id: "66666666-6666-4666-8666-666666666666",
          company_id: companyCrab,
          name: "Studio Design System",
          venture_id: ventureStudio,
          division_id: ventureStudio,
          owner_id: mockAdminUser.id,
          status: "active",
          visibility: "company",
          enabled_sections: ["overview", "work"],
          color: "blue",
          icon: "Layers",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ];

      const orMock = vi.fn().mockReturnValueOnce({
        order: vi.fn().mockResolvedValueOnce({
          data: mockProjects,
          error: null,
        }),
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            or: orMock,
          }),
        }),
      });

      const projects = await getProjects({ ventureId: ventureStudio });

      expect(projects).toHaveLength(1);
      expect(projects[0].name).toBe("Studio Design System");
      expect(projects[0].ventureId).toBe(ventureStudio);
      expect(orMock).toHaveBeenCalledWith(
        expect.stringContaining(`venture_id.eq.${ventureStudio}`)
      );
    });

    it("createProject rejects if specified venture belongs to another organization", async () => {
      // 1. Session verification
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Venture validation query returning null (inaccessible/cross-tenant)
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

      await expect(
        createProject({
          name: "Cross Tenant Attack Project",
          purpose: "Testing cross tenant rejection",
          ventureId: "99999999-9999-4999-8999-999999999999",
        })
      ).rejects.toThrow("Venture not found or inaccessible within your organization.");
    });
  });

  describe("Settings & Team Server Actions", () => {
    it("inviteMemberAction creates invitation and returns secure setup token", async () => {
      // 1. requirePermission check
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Check if user already exists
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

      // 3. Insert invitation mock
      const createdInviteRow = {
        id: "77777777-7777-4777-8777-777777777777",
        company_id: companyCrab,
        email: "newmember@crab.inc",
        role: "member",
        token: "7777777777777777777777777777777777777777777777777777777777777777",
        expires_at: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
        created_at: new Date().toISOString(),
      };

      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockReturnValueOnce({
          select: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: createdInviteRow,
              error: null,
            }),
          }),
        }),
      });

      // 4. Audit log insert mock
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      const res = await inviteMemberAction({
        email: "newmember@crab.inc",
        role: "member",
      });

      expect(res.success).toBe(true);
      expect(res.data?.token).toBeDefined();
      expect(res.data?.token.length).toBeGreaterThan(20);
      expect(res.data?.invitation.email).toBe("newmember@crab.inc");
    });

    it("updateMemberRoleAction rejects unauthorized self-role elevation", async () => {
      // Session verification as standard member
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: "88888888-8888-4888-8888-888888888888",
                company_id: companyCrab,
                role: "member",
                status: "active",
                name: "Standard Member",
                email: "member@crab.inc",
                timezone: "UTC",
              },
              error: null,
            }),
          }),
        }),
      });

      const res = await updateMemberRoleAction({
        userId: "88888888-8888-4888-8888-888888888888",
        role: "admin",
      });

      expect(res.success).toBe(false);
      expect(res.error).toContain("Permission denied");
    });

    it("revokeInvitationAction revokes invitation and records audit log", async () => {
      // 1. Session verification
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Fetch invitation before state
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              single: vi.fn().mockResolvedValueOnce({
                data: {
                  id: "inv-to-revoke",
                  company_id: companyCrab,
                  email: "revoke@crab.inc",
                },
                error: null,
              }),
            }),
          }),
        }),
      });

      // 3. Delete invitation
      mockSupabase.from.mockReturnValueOnce({
        delete: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockResolvedValueOnce({ error: null }),
          }),
        }),
      });

      // 4. Audit log insert
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      const res = await revokeInvitationAction("inv-to-revoke");
      expect(res.success).toBe(true);
    });

    it("setMemberStatusAction prevents suspending the final founder", async () => {
      // 1. Session verification
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Target user is founder
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              single: vi.fn().mockResolvedValueOnce({
                data: { id: "founder-user-id", role: "founder", company_id: companyCrab },
                error: null,
              }),
            }),
          }),
        }),
      });

      // 3. Count active founders returns 1 (only this founder)
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              eq: vi.fn().mockResolvedValueOnce({
                count: 1,
                error: null,
              }),
            }),
          }),
        }),
      });

      const res = await setMemberStatusAction("founder-user-id", "suspended");
      expect(res.success).toBe(false);
      expect(res.error).toContain("Cannot suspend the final active founder");
    });

    it("removeMemberAction deactivates non-founder member", async () => {
      // 1. Session verification
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Target user lookup
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              single: vi.fn().mockResolvedValueOnce({
                data: { id: "target-member-id", role: "member", company_id: companyCrab, status: "active" },
                error: null,
              }),
            }),
          }),
        }),
      });

      // 3. Update status to deactivated
      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockResolvedValueOnce({ error: null }),
          }),
        }),
      });

      // 4. Audit log insert
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      const res = await removeMemberAction("target-member-id");
      expect(res.success).toBe(true);
    });

    it("getVenturesAction returns accessible ventures", async () => {
      // 1. Session verification
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockAdminProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Fetch ventures
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            order: vi.fn().mockResolvedValueOnce({
              data: [
                {
                  id: ventureStudio,
                  company_id: companyCrab,
                  name: "Venture Studio",
                  slug: "venture-studio",
                  status: "building",
                  lead_id: mockAdminUser.id,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
              ],
              error: null,
            }),
          }),
        }),
      });

      // 3. Project counts
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            not: vi.fn().mockResolvedValueOnce({
              data: [],
              error: null,
            }),
          }),
        }),
      });

      const res = await getVenturesAction();
      expect(res.success).toBe(true);
      expect(res.data).toHaveLength(1);
      expect(res.data![0].name).toBe("Venture Studio");
    });
  });
});
