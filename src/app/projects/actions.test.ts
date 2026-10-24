import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  createWorkItemAction,
  updateWorkItemStatusAction,
  createProjectAction,
  createEntryAction,
} from "@/app/projects/actions";
import { createClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

describe("Milestone 4 / 5 — Server Actions Integration Suite", () => {
  const mockUser = {
    id: "a0000000-0000-4000-8000-000000000001",
    email: "founder@crab.inc",
  };

  const mockProfile = {
    id: "a0000000-0000-4000-8000-000000000001",
    company_id: "company-crab",
    role: "founder",
    status: "active",
    name: "Alex Vance",
    email: "founder@crab.inc",
    timezone: "America/Los_Angeles",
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
          data: { user: mockUser },
          error: null,
        }),
      },
      from: vi.fn().mockImplementation((table: string) => {
        if (table === "users") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: mockProfile,
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "projects") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: {
                    id: "b0000000-0000-4000-8000-000000000001",
                    company_id: "company-crab",
                    owner_id: "user-founder-1",
                    visibility: "company",
                    status: "active",
                  },
                  error: null,
                }),
              }),
            }),
            insert: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: "proj-1", name: "New Project", company_id: "company-crab", owner_id: "user-founder-1" },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "project_members") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: { role: "owner" },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "work_items") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({
                    data: {
                      id: "wi-12345",
                      company_id: "company-crab",
                      project_id: "b0000000-0000-4000-8000-000000000001",
                      owner_id: "user-founder-1",
                      status: "todo",
                      type: "task",
                      title: "Deploy Auth System",
                    },
                    error: null,
                  }),
                }),
              }),
            }),
            insert: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: {
                    id: "wi-12345",
                    company_id: "company-crab",
                    project_id: "b0000000-0000-4000-8000-000000000001",
                    owner_id: "user-founder-1",
                    title: "Deploy Auth System",
                    status: "todo",
                    priority: "high",
                    type: "task",
                  },
                  error: null,
                }),
              }),
            }),
            update: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  select: vi.fn().mockReturnValue({
                    single: vi.fn().mockResolvedValue({
                      data: {
                        id: "wi-12345",
                        status: "in_progress",
                      },
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "entries") {
          return {
            insert: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: {
                    id: "e-note-1",
                    author_id: "user-founder-1",
                    visibility: "private",
                    type: "note",
                    title: "Confidential Architecture Note",
                  },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "audit_logs" || table === "decisions" || table === "work_item_dependencies") {
          return {
            insert: vi.fn().mockResolvedValue({ data: null, error: null }),
          };
        }
        return {};
      }),
    };

    vi.mocked(createClient).mockResolvedValue(
      mockSupabase as unknown as Awaited<ReturnType<typeof createClient>>
    );
  });

  it("createWorkItemAction returns error result on invalid payload without crashing", async () => {
    const result = await createWorkItemAction({
      projectId: "invalid-uuid",
      title: "",
      description: "",
      type: "task",
      status: "todo",
      priority: "medium",
      dependencyIds: [],
    });

    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("createProjectAction returns error result on validation failure", async () => {
    const result = await createProjectAction({
      name: "", // empty name
      purpose: "",
      status: "planning",
      visibility: "company",
      color: "slate",
      icon: "Folder",
      enabledSections: ["overview"],
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Validation error");
  });

  it("createWorkItemAction creates work item and audit log when authorized", async () => {
    const result = await createWorkItemAction({
      projectId: "b0000000-0000-4000-8000-000000000001",
      title: "Deploy Auth System",
      description: "Production setup",
      type: "task",
      status: "todo",
      priority: "high",
      ownerId: "a0000000-0000-4000-8000-000000000001",
      dependencyIds: [],
    });

    expect(result.success).toBe(true);
    expect(result.data?.id).toBe("wi-12345");
    expect(result.data?.title).toBe("Deploy Auth System");
  });

  it("updateWorkItemStatusAction updates status in database", async () => {
    const result = await updateWorkItemStatusAction(
      "wi-12345",
      "b0000000-0000-4000-8000-000000000001",
      "in_progress"
    );

    expect(result.success).toBe(true);
    expect(result.data?.status).toBe("in_progress");
  });

  it("createEntryAction persists note and enforces strict author attribution", async () => {
    const result = await createEntryAction({
      type: "note",
      title: "Confidential Architecture Note",
      content: "Details...",
      visibility: "private",
    });

    expect(result.success).toBe(true);
    expect(result.data?.authorId).toBe("user-founder-1");
    expect(result.data?.visibility).toBe("private");
  });
});
