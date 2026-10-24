import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { createProject, addProjectMember } from "@/lib/server/projects";
import { createWorkItem } from "@/lib/server/work-items";
import { createEntry } from "@/lib/server/entries";
import { createClient } from "@/lib/supabase/server";
import { ForbiddenError } from "@/lib/dal";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

describe("Milestone 4 — Database-Backed Core Workflows & Server Persistence Tests", () => {
  const mockFounderUser = {
    id: "user-founder",
    email: "alex@crab.inc",
  };

  const mockFounderProfile = {
    id: "user-founder",
    company_id: "company-crab",
    role: "founder",
    status: "active",
    name: "Alex Vance",
    email: "alex@crab.inc",
    timezone: "America/Los_Angeles",
  };

  const mockMemberProfile = {
    id: "user-member",
    company_id: "company-crab",
    role: "member",
    status: "active",
    name: "Marcus Brody",
    email: "marcus@crab.inc",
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

  describe("Vertical Slice 1: Projects CRUD & Authorization", () => {
    it("rejects project creation by ordinary members (requires founder, admin, or manager)", async () => {
      // Mock session as ordinary member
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

      await expect(
        createProject({
          name: "Unauthorized Project",
          purpose: "Should fail",
          status: "planning",
          visibility: "company",
          color: "blue",
          icon: "Folder",
          enabledSections: ["overview"],
        })
      ).rejects.toThrow(ForbiddenError);
    });

    it("rejects project creation with empty name (server validation)", async () => {
      // Mock session as founder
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

      await expect(
        createProject({
          name: "   ", // whitespace only
          purpose: "Testing validation",
          status: "planning",
          visibility: "company",
          color: "slate",
          icon: "Folder",
          enabledSections: ["overview"],
        })
      ).rejects.toThrow("Validation error");
    });

    it("successfully creates project and appends audit log for authorized founder", async () => {
      // Mock session lookup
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

      const insertedRow = {
        id: "proj-new-123",
        company_id: "company-crab",
        owner_id: "user-founder",
        name: "Enterprise Identity Platform",
        purpose: "Single-sign-on implementation",
        status: "planning",
        visibility: "company",
        color: "slate",
        icon: "Folder",
        enabled_sections: ["overview", "work"],
        created_at: "2026-10-21T00:00:00Z",
        updated_at: "2026-10-21T00:00:00Z",
      };

      // Mock insert on projects
      const insertMock = vi.fn().mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          single: vi.fn().mockResolvedValueOnce({
            data: insertedRow,
            error: null,
          }),
        }),
      });
      mockSupabase.from.mockReturnValueOnce({ insert: insertMock });

      // Mock audit log insert
      const auditInsertMock = vi.fn().mockResolvedValueOnce({ data: null, error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: auditInsertMock });

      const project = await createProject({
        name: "Enterprise Identity Platform",
        purpose: "Single-sign-on implementation",
        status: "planning",
        visibility: "company",
        color: "slate",
        icon: "Folder",
        enabledSections: ["overview", "work"],
      });

      expect(project.id).toBe("proj-new-123");
      expect(project.name).toBe("Enterprise Identity Platform");
      expect(insertMock).toHaveBeenCalledWith(
        expect.objectContaining({
          company_id: "company-crab",
          owner_id: "user-founder",
          name: "Enterprise Identity Platform",
        })
      );
      expect(auditInsertMock).toHaveBeenCalledWith(
        expect.objectContaining({
          company_id: "company-crab",
          actor_id: "user-founder",
          action: "create",
          entity_type: "project",
        })
      );
    });
  });

  describe("Vertical Slice 2: Work Items Persistence & Guards", () => {
    it("validates title is required and rejects empty work items", async () => {
      await expect(
        createWorkItem({
          projectId: "00000000-0000-0000-0000-000000000001",
          title: "",
          description: "",
          type: "task",
          status: "todo",
          priority: "medium",
          dependencyIds: [],
        })
      ).rejects.toThrow("Validation error");
    });
  });

  describe("Vertical Slice 3: Decisions & Strict Private Note Isolation", () => {
    it("creates decision and inserts matching record into decisions table", async () => {
      // Mock session lookup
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

      // Mock entry insert
      const entryRow = {
        id: "entry-dec-1",
        company_id: "company-crab",
        project_id: null,
        author_id: "user-founder",
        type: "decision",
        title: "Adopt PostgreSQL 16 Partitioning",
        content: "Rationale...",
        visibility: "company",
        published_at: "2026-10-21T00:00:00Z",
        version_count: 1,
        created_at: "2026-10-21T00:00:00Z",
        updated_at: "2026-10-21T00:00:00Z",
      };

      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockReturnValueOnce({
          select: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: entryRow,
              error: null,
            }),
          }),
        }),
      });

      // Mock decision insert
      const decisionInsertMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: decisionInsertMock });

      // Mock audit log insert
      mockSupabase.from.mockReturnValueOnce({ insert: vi.fn().mockResolvedValueOnce({ error: null }) });

      const entry = await createEntry({
        type: "decision",
        title: "Adopt PostgreSQL 16 Partitioning",
        content: "Rationale...",
        visibility: "company",
        reversibility: "type_1",
      });

      expect(entry.id).toBe("entry-dec-1");
      expect(entry.type).toBe("decision");
      expect(decisionInsertMock).toHaveBeenCalledWith(
        expect.objectContaining({
          entry_id: "entry-dec-1",
          reversibility: "type_1",
          status: "proposed",
        })
      );
    });

    it("redacts private note content in audit_logs.after_state when visibility is 'private'", async () => {
      // Mock session lookup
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

      const privateEntryRow = {
        id: "entry-priv-1",
        company_id: "company-crab",
        project_id: null,
        author_id: "user-founder",
        type: "note",
        title: "Confidential Strategy Note",
        content: "Top secret executive compensation notes",
        visibility: "private",
        published_at: null,
        version_count: 1,
        created_at: "2026-10-21T00:00:00Z",
        updated_at: "2026-10-21T00:00:00Z",
      };

      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockReturnValueOnce({
          select: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: privateEntryRow,
              error: null,
            }),
          }),
        }),
      });

      const auditInsertMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: auditInsertMock });

      const entry = await createEntry({
        type: "note",
        title: "Confidential Strategy Note",
        content: "Top secret executive compensation notes",
        visibility: "private",
      });

      expect(entry.id).toBe("entry-priv-1");
      expect(auditInsertMock).toHaveBeenCalledWith(
        expect.objectContaining({
          company_id: "company-crab",
          actor_id: "user-founder",
          action: "create",
          entity_type: "entry",
          entity_id: "entry-priv-1",
          after_state: expect.objectContaining({
            content: "[REDACTED_PRIVATE_CONTENT]",
            title: "Confidential Strategy Note",
            visibility: "private",
          }),
        })
      );
    });

    it("preserves content in audit_logs.after_state when visibility is 'company'", async () => {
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

      const publicEntryRow = {
        id: "entry-pub-1",
        company_id: "company-crab",
        project_id: null,
        author_id: "user-founder",
        type: "update",
        title: "Public Release Update",
        content: "Everyone can read this update.",
        visibility: "company",
        published_at: "2026-10-21T00:00:00Z",
        version_count: 1,
        created_at: "2026-10-21T00:00:00Z",
        updated_at: "2026-10-21T00:00:00Z",
      };

      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockReturnValueOnce({
          select: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: publicEntryRow,
              error: null,
            }),
          }),
        }),
      });

      const auditInsertMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: auditInsertMock });

      const entry = await createEntry({
        type: "update",
        title: "Public Release Update",
        content: "Everyone can read this update.",
        visibility: "company",
      });

      expect(entry.id).toBe("entry-pub-1");
      expect(auditInsertMock).toHaveBeenCalledWith(
        expect.objectContaining({
          after_state: expect.objectContaining({
            content: "Everyone can read this update.",
          }),
        })
      );
    });
  });

  describe("Vertical Slice 4: Project Membership & Role Audit Integrity", () => {
    it("adds a member to project and records immutable audit log with actor attribution", async () => {
      // 1. Session profile lookup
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

      const targetProjectId = "11111111-1111-4111-8111-111111111111";
      const targetUserId = "22222222-2222-4222-8222-222222222222";

      // 2. canAccessProject: fetch project
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: targetProjectId,
                company_id: "company-crab",
                owner_id: "user-founder",
                visibility: "company",
              },
              error: null,
            }),
          }),
        }),
      });

      // 3. canAccessProject: fetch project_members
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

      // 4. validateAssigneeTenant: fetch target user
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          eq: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: {
                id: targetUserId,
                company_id: "company-crab",
                status: "active",
              },
              error: null,
            }),
          }),
        }),
      });

      // 5. insert into project_members
      const memberRow = {
        id: "pm-100",
        project_id: targetProjectId,
        user_id: targetUserId,
        role: "contributor",
      };

      mockSupabase.from.mockReturnValueOnce({
        insert: vi.fn().mockReturnValueOnce({
          select: vi.fn().mockReturnValueOnce({
            single: vi.fn().mockResolvedValueOnce({
              data: memberRow,
              error: null,
            }),
          }),
        }),
      });

      // 6. insert into audit_logs
      const auditInsertMock = vi.fn().mockResolvedValueOnce({ error: null });
      mockSupabase.from.mockReturnValueOnce({ insert: auditInsertMock });

      const res = await addProjectMember({
        projectId: targetProjectId,
        userId: targetUserId,
        role: "contributor",
      });

      expect(res.success).toBe(true);
      expect(res.memberId).toBe("pm-100");
      expect(auditInsertMock).toHaveBeenCalledWith(
        expect.objectContaining({
          company_id: "company-crab",
          actor_id: "user-founder",
          action: "create",
          entity_type: "project_member",
          entity_id: "pm-100",
          after_state: memberRow,
        })
      );
    });
  });
});
