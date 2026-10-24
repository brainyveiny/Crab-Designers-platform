import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  inviteMember,
  revokeInvitation,
  updateMemberRole,
  removeMember,
  transferOrganizationOwnership,
} from "@/lib/server/organization";
import { createVenture, updateVenture, addVentureMember } from "@/lib/server/ventures";
import { createClient } from "@/lib/supabase/server";
import { ForbiddenError } from "@/lib/dal";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

describe("Crab Designer Platform — Stage 1 Organization & Ventures Lifecycle Tests", () => {
  const companyCrab = "company-crab-001";

  const mockFounderUser = {
    id: "user-founder-01",
    email: "alex@crab.inc",
  };

  const mockFounderProfile = {
    id: "user-founder-01",
    company_id: companyCrab,
    role: "founder",
    status: "active",
    name: "Alex Vance",
    email: "alex@crab.inc",
    timezone: "America/Los_Angeles",
  };

  const mockMemberProfile = {
    id: "user-member-02",
    company_id: companyCrab,
    role: "member",
    status: "active",
    name: "Elena Rostova",
    email: "elena@crab.inc",
    timezone: "Europe/London",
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
          data: { user: mockFounderUser },
          error: null,
        }),
      },
      from: vi.fn(),
    };

    vi.mocked(createClient).mockResolvedValue(
      mockSupabase as unknown as Awaited<ReturnType<typeof createClient>>
    );
  });

  describe("Organization Membership Lifecycle", () => {
    it("creates an invitation with secure token and records audit log", async () => {
      // 1. Session lookup (Founder)
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockFounderProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. Existing user check (returns null = new user)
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

      // 3. Invitation insert
      const invRow = {
        id: "inv-100",
        company_id: companyCrab,
        email: "sarah@crab.inc",
        role: "manager",
        invited_by: mockFounderProfile.id,
        token: "token123abc",
        expires_at: "2026-10-28T00:00:00Z",
        accepted_at: null,
        created_at: "2026-10-21T00:00:00Z",
      };

      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockReturnValueOnce({
          select: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: invRow,
              error: null,
            }),
          }),
        }),
      });

      // 4. Audit log insert
      const auditMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: auditMock });

      const res = await inviteMember({
        email: "sarah@crab.inc",
        role: "manager",
      });

      expect(res.id).toBe("inv-100");
      expect(res.email).toBe("sarah@crab.inc");
      expect(auditMock).toHaveBeenCalledWith(
        expect.objectContaining({
          company_id: companyCrab,
          actor_id: mockFounderProfile.id,
          action: "create",
          entity_type: "invitation",
          entity_id: "inv-100",
        })
      );
    });

    it("prevents self-role elevation by standard members", async () => {
      // Session as member
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockMemberProfile,
              error: null,
            }),
          }),
        }),
      });

      // Attempting to elevate self
      await expect(
        updateMemberRole({
          userId: mockMemberProfile.id,
          role: "admin",
        })
      ).rejects.toThrow(ForbiddenError);
    });

    it("safeguard: prevents demoting the final active founder", async () => {
      // 1. Session lookup (Founder)
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockFounderProfile,
              error: null,
            }),
          }),
        }),
      });

      const otherFounderId = "33333333-3333-4333-8333-333333333333";

      // 2. Fetch target user
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              single: vi.fn().mockResolvedValueOnce({
                data: {
                  id: otherFounderId,
                  role: "founder",
                  status: "active",
                },
                error: null,
              }),
            }),
          }),
        }),
      });

      // 3. Count founders in organization (only 1 active founder remains)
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

      await expect(
        updateMemberRole({
          userId: otherFounderId,
          role: "member",
        })
      ).rejects.toThrow("Cannot demote the final founder");
    });

    it("transfers organization ownership from founder to another active member", async () => {
      // 1. Session lookup (Founder)
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockFounderProfile,
              error: null,
            }),
          }),
        }),
      });

      const newFounderId = "11111111-1111-4111-8111-111111111111";

      // 2. Target user lookup
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              single: vi.fn().mockResolvedValueOnce({
                data: {
                  id: newFounderId,
                  company_id: companyCrab,
                  status: "active",
                  role: "admin",
                },
                error: null,
              }),
            }),
          }),
        }),
      });

      // 3. Elevate target user to founder
      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockResolvedValueOnce({ error: null }),
          }),
        }),
      });

      // 4. Demote previous founder to admin
      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockResolvedValueOnce({ error: null }),
          }),
        }),
      });

      // 5. Audit log insert
      const auditMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: auditMock });

      const res = await transferOrganizationOwnership(newFounderId);
      expect(res.success).toBe(true);
      expect(auditMock).toHaveBeenCalledWith(
        expect.objectContaining({
          company_id: companyCrab,
          actor_id: mockFounderProfile.id,
          action: "permission_change",
          entity_type: "organization_ownership",
          after_state: expect.objectContaining({
            founder_id: newFounderId,
            previous_founder_role: "admin",
          }),
        })
      );
    });
  });

  describe("Venture Foundation & Scoped RBAC", () => {
    it("creates a venture, validates lead tenant, and assigns lead membership", async () => {
      // 1. Session lookup (Founder)
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockFounderProfile,
              error: null,
            }),
          }),
        }),
      });

      const leadId = "22222222-2222-4222-8222-222222222222";

      // 2. validateAssigneeTenant for lead
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: leadId,
                company_id: companyCrab,
                status: "active",
              },
              error: null,
            }),
          }),
        }),
      });

      const ventureRow = {
        id: "venture-alpha-1",
        company_id: companyCrab,
        name: "Crab Studio Venture",
        slug: "crab-studio",
        description: "Studio venture",
        status: "discovery",
        lead_id: leadId,
        created_at: "2026-10-21T00:00:00Z",
        updated_at: "2026-10-21T00:00:00Z",
      };

      // 3. Insert venture
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockReturnValueOnce({
          select: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: ventureRow,
              error: null,
            }),
          }),
        }),
      });

      // 4. Insert lead into venture_members
      const memberInsertMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: memberInsertMock });

      // 5. Insert audit log
      const auditMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: auditMock });

      const venture = await createVenture({
        name: "Crab Studio Venture",
        slug: "crab-studio",
        description: "Studio venture",
        leadId,
      });

      expect(venture.id).toBe("venture-alpha-1");
      expect(venture.name).toBe("Crab Studio Venture");
      expect(memberInsertMock).toHaveBeenCalledWith(
        expect.objectContaining({
          venture_id: "venture-alpha-1",
          user_id: leadId,
          role: "lead",
        })
      );
      expect(auditMock).toHaveBeenCalledWith(
        expect.objectContaining({
          company_id: companyCrab,
          action: "create",
          entity_type: "venture",
          entity_id: "venture-alpha-1",
        })
      );
    });

    it("revokes an invitation and records audit log", async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockFounderProfile,
              error: null,
            }),
          }),
        }),
      });

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              single: vi.fn().mockResolvedValueOnce({
                data: { id: "inv-99", email: "revoke@crab.inc", role: "member" },
                error: null,
              }),
            }),
          }),
        }),
      });

      mockSupabase.from.mockReturnValueOnce({
        delete: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockResolvedValueOnce({ error: null }),
          }),
        }),
      });

      const auditMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: auditMock });

      const res = await revokeInvitation("inv-99");
      expect(res.success).toBe(true);
      expect(auditMock).toHaveBeenCalledWith(
        expect.objectContaining({
          company_id: companyCrab,
          action: "delete",
          entity_type: "invitation",
          entity_id: "inv-99",
        })
      );
    });

    it("removes a member by deactivating their status and auditing the event", async () => {
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockFounderProfile,
              error: null,
            }),
          }),
        }),
      });

      const targetUserId = "44444444-4444-4444-8444-444444444444";

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              single: vi.fn().mockResolvedValueOnce({
                data: { id: targetUserId, role: "member", status: "active" },
                error: null,
              }),
            }),
          }),
        }),
      });

      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockResolvedValueOnce({ error: null }),
          }),
        }),
      });

      const auditMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: auditMock });

      const res = await removeMember(targetUserId);
      expect(res.success).toBe(true);
      expect(auditMock).toHaveBeenCalledWith(
        expect.objectContaining({
          company_id: companyCrab,
          action: "delete",
          entity_type: "user",
          entity_id: targetUserId,
        })
      );
    });

    it("updates a venture and records audit log", async () => {
      const ventureId = "55555555-5555-4555-8555-555555555555";

      // 1. Session lookup
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockFounderProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. canAccessVenture: fetch venture
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: ventureId,
                company_id: companyCrab,
                lead_id: mockFounderProfile.id,
                status: "discovery",
              },
              error: null,
            }),
          }),
        }),
      });

      // 3. canAccessVenture: fetch venture_members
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

      // 4. Fetch before state
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: { id: ventureId, name: "Old Venture", status: "discovery" },
              error: null,
            }),
          }),
        }),
      });

      // 5. Update venture
      const updatedVentureRow = {
        id: ventureId,
        company_id: companyCrab,
        name: "Scaling Venture",
        slug: "scaling-venture",
        description: "Scaling",
        status: "scaling",
        lead_id: mockFounderProfile.id,
        created_at: "2026-10-21T00:00:00Z",
        updated_at: "2026-10-21T00:00:00Z",
      };

      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            eq: vi.fn().mockReturnValueOnce({
              select: vi.fn().mockReturnValueOnce({
                single: vi.fn().mockResolvedValueOnce({
                  data: updatedVentureRow,
                  error: null,
                }),
              }),
            }),
          }),
        }),
      });

      // 6. Audit log insert
      const auditMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: auditMock });

      const res = await updateVenture(ventureId, {
        name: "Scaling Venture",
        status: "scaling",
      });

      expect(res.name).toBe("Scaling Venture");
      expect(res.status).toBe("scaling");
      expect(auditMock).toHaveBeenCalledWith(
        expect.objectContaining({
          company_id: companyCrab,
          action: "update",
          entity_type: "venture",
          entity_id: ventureId,
        })
      );
    });

    it("adds a member to a venture and validates tenant", async () => {
      const ventureId = "66666666-6666-4666-8666-666666666666";
      const memberUserId = "77777777-7777-4777-8777-777777777777";

      // 1. Session lookup
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: mockFounderProfile,
              error: null,
            }),
          }),
        }),
      });

      // 2. canAccessVenture: fetch venture
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: ventureId,
                company_id: companyCrab,
                lead_id: mockFounderProfile.id,
                status: "building",
              },
              error: null,
            }),
          }),
        }),
      });

      // 3. canAccessVenture: fetch venture_members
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

      // 4. validateAssigneeTenant
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: { id: memberUserId, company_id: companyCrab, status: "active" },
              error: null,
            }),
          }),
        }),
      });

      // 5. Insert venture member
      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockResolvedValueOnce({ error: null }),
      });

      // 6. Audit log insert
      const auditMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: auditMock });

      const res = await addVentureMember({
        ventureId,
        userId: memberUserId,
        role: "contributor",
      });

      expect(res.success).toBe(true);
      expect(auditMock).toHaveBeenCalledWith(
        expect.objectContaining({
          company_id: companyCrab,
          action: "create",
          entity_type: "venture_member",
          entity_id: `${ventureId}:${memberUserId}`,
        })
      );
    });
  });
});
