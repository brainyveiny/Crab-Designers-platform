import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { createWorkItem, updateWorkItem } from "@/lib/server/work-items";
import { createProject, addProjectMember, removeProjectMember } from "@/lib/server/projects";
import { approveDecision } from "@/lib/server/entries";
import { createClient } from "@/lib/supabase/server";
import * as dal from "@/lib/dal";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/dal", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/dal")>();
  return {
    ...actual,
    verifySession: vi.fn(),
    canAccessProject: vi.fn(),
    canApproveDecision: vi.fn(),
    validateAssigneeTenant: vi.fn(),
  };
});

describe("Transactional Audit Integrity — RPC Dispatch & Failure Tests", () => {
  const companyId = "11111111-1111-4111-a111-111111111111";
  const projectId = "33333333-3333-4333-a333-333333333333";
  const userId = "55555555-5555-4555-a555-555555555555";
  const memberId = "66666666-6666-4666-a666-666666666666";

  const mockSession = {
    authUserId: userId,
    email: "lead@crab.inc",
    profile: {
      id: userId,
      companyId,
      role: "founder" as const,
      status: "active" as const,
      fullName: "Lead Engineer",
      email: "lead@crab.inc",
      timezone: "UTC",
    },
  };

  let mockSupabase: {
    rpc: ReturnType<typeof vi.fn>;
    from: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dal.verifySession).mockResolvedValue(mockSession as unknown as Awaited<ReturnType<typeof dal.verifySession>>);
    vi.mocked(dal.canAccessProject).mockResolvedValue({
      session: mockSession as unknown as Awaited<ReturnType<typeof dal.verifySession>>,
      projectRole: "owner",
    } as unknown as Awaited<ReturnType<typeof dal.canAccessProject>>);
    vi.mocked(dal.canApproveDecision).mockResolvedValue({
      session: mockSession as unknown as Awaited<ReturnType<typeof dal.verifySession>>,
    } as unknown as Awaited<ReturnType<typeof dal.canApproveDecision>>);
    vi.mocked(dal.validateAssigneeTenant).mockResolvedValue(undefined as never);

    mockSupabase = {
      rpc: vi.fn(),
      from: vi.fn(),
    };
    vi.mocked(createClient).mockResolvedValue(mockSupabase as unknown as Awaited<ReturnType<typeof createClient>>);
  });

  describe("1. Transactional Work Item Creation (create_work_item_tx)", () => {
    it("dispatches atomic create_work_item_tx and returns mapped work item upon success", async () => {
      const mockRpcResponse = {
        success: true,
        work_item: {
          id: "wi-tx-001",
          company_id: companyId,
          project_id: projectId,
          title: "Build Zero-Knowledge Engine",
          description: "High integrity engine",
          type: "task",
          status: "todo",
          priority: "high",
          owner_id: userId,
          due_date: "2026-11-01T00:00:00Z",
          created_at: "2026-10-22T10:00:00Z",
          updated_at: "2026-10-22T10:00:00Z",
        },
        event_id: "evt-tx-001",
      };

      mockSupabase.rpc.mockResolvedValueOnce({
        data: mockRpcResponse,
        error: null,
      });

      const result = await createWorkItem({
        projectId,
        title: "Build Zero-Knowledge Engine",
        description: "High integrity engine",
        type: "task",
        status: "todo",
        priority: "high",
        ownerId: userId,
        dependencyIds: [],
      });

      expect(mockSupabase.rpc).toHaveBeenCalledWith("create_work_item_tx", expect.objectContaining({
        p_project_id: projectId,
        p_title: "Build Zero-Knowledge Engine",
        p_priority: "high",
        p_owner_id: userId,
        p_caller_id: userId,
      }));
      expect(result.id).toBe("wi-tx-001");
      expect(result.title).toBe("Build Zero-Knowledge Engine");
    });
  });

  describe("2. Transactional Work Item Update (update_work_item_tx)", () => {
    it("invokes update_work_item_tx for atomic status mutation and event persistence", async () => {
      const itemId = "wi-tx-002";
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: {
            id: itemId,
            company_id: companyId,
            project_id: projectId,
            owner_id: userId,
            status: "in_progress",
            title: "Security Hardening",
          },
          error: null,
        }),
      });

      mockSupabase.rpc.mockResolvedValueOnce({
        data: {
          success: true,
          work_item: {
            id: itemId,
            company_id: companyId,
            project_id: projectId,
            owner_id: userId,
            title: "Security Hardening",
            status: "done",
            type: "task",
            priority: "urgent",
            description: "",
            created_at: "2026-10-22T10:00:00Z",
            updated_at: "2026-10-22T10:10:00Z",
          },
          event_id: "evt-status-002",
        },
        error: null,
      });

      const updated = await updateWorkItem(itemId, { status: "done" });
      expect(mockSupabase.rpc).toHaveBeenCalledWith("update_work_item_tx", expect.objectContaining({
        p_item_id: itemId,
        p_status: "done",
        p_caller_id: userId,
      }));
      expect(updated.status).toBe("done");
    });
  });

  describe("3. Transactional Project Creation (create_project_tx)", () => {
    it("invokes create_project_tx with full project attributes and returns created project", async () => {
      mockSupabase.rpc.mockResolvedValueOnce({
        data: {
          success: true,
          project: {
            id: "proj-tx-100",
            company_id: companyId,
            owner_id: userId,
            name: "Hyper Ledger",
            purpose: "Single-transaction platform auditability",
            status: "planning",
            visibility: "company",
            color: "emerald",
            icon: "Shield",
            enabled_sections: ["overview", "work", "history"],
            created_at: "2026-10-22T10:00:00Z",
            updated_at: "2026-10-22T10:00:00Z",
          },
          event_id: "evt-proj-100",
        },
        error: null,
      });

      const project = await createProject({
        name: "Hyper Ledger",
        purpose: "Single-transaction platform auditability",
        status: "planning",
        color: "emerald",
        icon: "Shield",
      });

      expect(mockSupabase.rpc).toHaveBeenCalledWith("create_project_tx", expect.objectContaining({
        p_name: "Hyper Ledger",
        p_caller_id: userId,
      }));
      expect(project.id).toBe("proj-tx-100");
      expect(project.name).toBe("Hyper Ledger");
    });
  });

  describe("4. Transactional Project Membership (add_project_member_tx & remove_project_member_tx)", () => {
    it("calls add_project_member_tx atomically", async () => {
      mockSupabase.rpc.mockResolvedValueOnce({
        data: { success: true, project_id: projectId, user_id: memberId, role: "contributor" },
        error: null,
      });

      const res = await addProjectMember({
        projectId,
        userId: memberId,
        role: "contributor",
      });

      expect(mockSupabase.rpc).toHaveBeenCalledWith("add_project_member_tx", expect.objectContaining({
        p_project_id: projectId,
        p_user_id: memberId,
        p_role: "contributor",
      }));
      expect(res.success).toBe(true);
    });

    it("calls remove_project_member_tx atomically", async () => {
      mockSupabase.rpc.mockResolvedValueOnce({
        data: { success: true },
        error: null,
      });

      const res = await removeProjectMember(projectId, memberId);

      expect(mockSupabase.rpc).toHaveBeenCalledWith("remove_project_member_tx", expect.objectContaining({
        p_project_id: projectId,
        p_user_id: memberId,
      }));
      expect(res.success).toBe(true);
    });
  });

  describe("5. Transactional Decision Approval & Rejection (approve_decision_tx)", () => {
    it("executes approve_decision_tx atomically", async () => {
      const entryId = "entry-dec-500";
      mockSupabase.rpc.mockResolvedValueOnce({
        data: { success: true, entry_id: entryId, status: "approved" },
        error: null,
      });

      const res = await approveDecision(entryId, "approved", "Architectural consensus achieved");

      expect(mockSupabase.rpc).toHaveBeenCalledWith("approve_decision_tx", expect.objectContaining({
        p_entry_id: entryId,
        p_status: "approved",
        p_rationale: "Architectural consensus achieved",
      }));
      expect(res.success).toBe(true);
    });
  });
});
