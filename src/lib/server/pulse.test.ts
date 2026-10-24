import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  getCompanyPulseData,
  createCompanyObjective,
  updateCompanyObjective,
} from "@/lib/server/pulse";
import { createClient } from "@/lib/supabase/server";
import { ForbiddenError } from "@/lib/dal";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

describe("Crab Designer Platform — Company Pulse & Strategic Intelligence Tests", () => {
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

  const mockCreatorUser = {
    id: "user-creator-02",
    email: "creator@indie.studio",
  };

  const mockCreatorProfile = {
    id: "user-creator-02",
    company_id: companyCrab,
    role: "creator",
    status: "active",
    name: "Indie Creator",
    email: "creator@indie.studio",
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
          data: { user: mockFounderUser },
          error: null,
        }),
      },
      from: vi.fn((table: string) => {
        if (table === "users") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: mockFounderProfile,
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "company_objectives") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                order: vi.fn().mockResolvedValue({
                  data: [
                    {
                      id: "obj-1",
                      company_id: companyCrab,
                      title: "Launch Creator Venture Studio",
                      description: "Scale intake across 10 independent creators",
                      time_horizon: "Q4 2026",
                      status: "active",
                      target_metric: "10 onboarded ventures",
                      current_metric_value: null,
                      owner_id: mockFounderUser.id,
                      created_at: "2026-10-20T10:00:00Z",
                      updated_at: "2026-10-20T10:00:00Z",
                    },
                  ],
                  error: null,
                }),
              }),
            }),
            insert: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: {
                    id: "obj-2",
                    company_id: companyCrab,
                    title: "Hardware Prototype Testing",
                    description: "Verify modular chassis design",
                    time_horizon: "Q1 2027",
                    status: "draft",
                    target_metric: "1 working physical prototype",
                    current_metric_value: null,
                    owner_id: mockFounderUser.id,
                    created_at: "2026-10-22T10:00:00Z",
                    updated_at: "2026-10-22T10:00:00Z",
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
                        id: "obj-1",
                        company_id: companyCrab,
                        title: "Updated Objective",
                        description: "Updated description",
                        time_horizon: "Q4 2026",
                        status: "active",
                        target_metric: "15 onboarded ventures",
                        current_metric_value: null,
                        owner_id: mockFounderUser.id,
                        created_at: "2026-10-20T10:00:00Z",
                        updated_at: "2026-10-22T10:00:00Z",
                      },
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        }

        if (table === "ventures") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                order: vi.fn().mockResolvedValue({
                  data: [
                    {
                      id: "ven-1",
                      company_id: companyCrab,
                      name: "Crab Studio Core",
                      slug: "crab-core",
                      description: "Internal company venture",
                      status: "building",
                      origin: "internal",
                      lead_id: mockFounderUser.id,
                      created_at: "2026-10-18T10:00:00Z",
                      updated_at: "2026-10-18T10:00:00Z",
                    },
                    {
                      id: "ven-2",
                      company_id: companyCrab,
                      name: "Indie Creator Sound Tool",
                      slug: "creator-sound-tool",
                      description: "External creator venture",
                      status: "discovery",
                      origin: "creator",
                      lead_id: mockCreatorUser.id,
                      created_at: "2026-10-21T10:00:00Z",
                      updated_at: "2026-10-21T10:00:00Z",
                    },
                  ],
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
                order: vi.fn().mockResolvedValue({
                  data: [
                    {
                      id: "proj-1",
                      company_id: companyCrab,
                      venture_id: "ven-1",
                      owner_id: mockFounderUser.id,
                      name: "Core Platform Alpha",
                      purpose: "Foundational application",
                      status: "active",
                      visibility: "company",
                      created_at: "2026-10-18T10:00:00Z",
                      updated_at: "2026-10-18T10:00:00Z",
                    },
                  ],
                  error: null,
                }),
                not: vi.fn().mockImplementation((col: string) => {
                  if (col === "github_repo_id") {
                    return Promise.resolve({ data: [], error: null });
                  }
                  return Promise.resolve({
                    data: [{ venture_id: "ven-1" }],
                    error: null,
                  });
                }),
              }),
            }),
          };
        }

        if (table === "work_items") {
          return {
            select: vi.fn().mockReturnValue({
              in: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [
                    {
                      id: "wi-overdue-milestone",
                      project_id: "proj-1",
                      company_id: companyCrab,
                      type: "milestone",
                      title: "Deliver Prototype Architecture",
                      status: "in_progress",
                      priority: "high",
                      due_date: "2026-10-15T00:00:00Z", // Past date (overdue)
                      created_at: "2026-10-10T10:00:00Z",
                      updated_at: "2026-10-10T10:00:00Z",
                    },
                    {
                      id: "wi-active-blocker",
                      project_id: "proj-1",
                      company_id: companyCrab,
                      type: "blocker",
                      title: "OAuth Secret Provisioning Halted",
                      status: "blocked",
                      priority: "urgent",
                      due_date: null,
                      created_at: "2026-10-20T10:00:00Z",
                      updated_at: "2026-10-20T10:00:00Z",
                    },
                  ],
                  error: null,
                }),
              }),
            }),
          };
        }

        if (table === "entries") {
          return {
            select: vi.fn().mockReturnValue({
              in: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  eq: vi.fn().mockResolvedValue({
                    data: [
                      {
                        id: "entry-dec-1",
                        project_id: "proj-1",
                        company_id: companyCrab,
                        author_id: mockFounderUser.id,
                        type: "decision",
                        title: "Adopt Postgres RLS Architecture",
                        content: "Decision rationale",
                        visibility: "company",
                        published_at: null, // Pending approval
                        created_at: "2026-10-21T10:00:00Z",
                        updated_at: "2026-10-21T10:00:00Z",
                      },
                    ],
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }

        if (table === "audit_logs") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                order: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue({
                    data: [
                      {
                        id: "log-1",
                        company_id: companyCrab,
                        actor_id: mockFounderUser.id,
                        action: "create",
                        entity_type: "venture",
                        entity_id: "ven-1",
                        after_state: { title: "Crab Studio Core" },
                        created_at: "2026-10-22T09:00:00Z",
                      },
                    ],
                    error: null,
                  }),
                }),
              }),
            }),
            insert: vi.fn().mockResolvedValue({ error: null }),
          };
        }

        if (table === "metrics") {
          return {
            select: vi.fn().mockReturnValue({
              in: vi.fn().mockReturnValue({
                order: vi.fn().mockResolvedValue({
                  data: [],
                  error: null,
                }),
              }),
            }),
          };
        }

        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        };
      }),
    };

    (createClient as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockSupabase);
  });

  it("1. getCompanyPulseData aggregates verified organization data for internal founders", async () => {
    const pulse = await getCompanyPulseData();

    expect(pulse.organizationName).toBe("Crab Inc.");
    expect(pulse.strategicPriorities).toHaveLength(1);
    expect(pulse.strategicPriorities[0].title).toBe("Launch Creator Venture Studio");

    // Portfolio distinction
    expect(pulse.ventures).toHaveLength(2);
    const internalVenture = pulse.ventures.find((v) => v.id === "ven-1");
    const creatorVenture = pulse.ventures.find((v) => v.id === "ven-2");
    expect(internalVenture?.origin).toBe("internal");
    expect(creatorVenture?.origin).toBe("creator");

    // Attention items
    expect(pulse.attentionRequired.overdueMilestones).toHaveLength(1);
    expect(pulse.attentionRequired.overdueMilestones[0].id).toBe("wi-overdue-milestone");
    expect(pulse.attentionRequired.blockers).toHaveLength(1);
    expect(pulse.attentionRequired.blockers[0].id).toBe("wi-active-blocker");
    expect(pulse.attentionRequired.pendingDecisions).toHaveLength(1);

    // Truthful data freshness (never 0 fake commits)
    expect(pulse.dataFreshness.internalDbStatus).toBe("live");
    expect(pulse.dataFreshness.engineeringSync.status).toBe("pending_setup");
    expect(pulse.dataFreshness.engineeringSync.lastSyncAt).toBeNull();
  });

  it("2. getCompanyPulseData strictly isolates creator views from internal strategic objectives", async () => {
    // Switch auth session to creator
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: mockCreatorUser },
      error: null,
    });
    mockSupabase.from = vi.fn((table: string) => {
      if (table === "users") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: mockCreatorProfile,
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "ventures") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              order: vi.fn().mockResolvedValue({
                data: [
                  {
                    id: "ven-1",
                    company_id: companyCrab,
                    name: "Crab Studio Core",
                    slug: "crab-core",
                    origin: "internal",
                    lead_id: mockFounderUser.id,
                  },
                  {
                    id: "ven-2",
                    company_id: companyCrab,
                    name: "Indie Creator Sound Tool",
                    slug: "creator-sound-tool",
                    origin: "creator",
                    lead_id: mockCreatorUser.id,
                  },
                ],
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
              order: vi.fn().mockResolvedValue({
                data: [],
                error: null,
              }),
              not: vi.fn().mockResolvedValue({ data: [], error: null }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnValue({
          in: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue({ data: [], error: null }),
            }),
          }),
        }),
      };
    });

    const creatorPulse = await getCompanyPulseData();

    // Invariant: Creators must have ZERO internal corporate objectives
    expect(creatorPulse.strategicPriorities).toHaveLength(0);

    // Invariant: Creators must only see ventures they lead or belong to
    expect(creatorPulse.ventures).toHaveLength(1);
    expect(creatorPulse.ventures[0].id).toBe("ven-2");
    expect(creatorPulse.ventures[0].origin).toBe("creator");
  });

  it("3. createCompanyObjective requires founder or admin permissions", async () => {
    // Attempt as member
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: "user-member-03", email: "member@crab.inc" } },
      error: null,
    });
    mockSupabase.from = vi.fn((table: string) => {
      if (table === "users") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: {
                  id: "user-member-03",
                  company_id: companyCrab,
                  role: "member", // Member cannot manage company objectives
                  status: "active",
                  name: "Regular Member",
                  email: "member@crab.inc",
                  timezone: "UTC",
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ data: [], error: null }) }),
      };
    });

    await expect(
      createCompanyObjective({
        title: "Unauthorized Objective Creation",
        timeHorizon: "Q4 2026",
        status: "active",
        description: "",
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it("4. createCompanyObjective succeeds for founder and validates required inputs", async () => {
    const created = await createCompanyObjective({
      title: "Hardware Prototype Testing",
      description: "Verify modular chassis design",
      timeHorizon: "Q1 2027",
      status: "draft",
      targetMetric: "1 working physical prototype",
    });

    expect(created.title).toBe("Hardware Prototype Testing");
    expect(created.timeHorizon).toBe("Q1 2027");
    expect(created.targetMetric).toBe("1 working physical prototype");
  });

  it("5. updateCompanyObjective updates objective fields and validates schema", async () => {
    const updated = await updateCompanyObjective("obj-1", {
      title: "Updated Objective",
      targetMetric: "15 onboarded ventures",
    });

    expect(updated.title).toBe("Updated Objective");
    expect(updated.targetMetric).toBe("15 onboarded ventures");
  });
});
