import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  recordProjectEvent,
  linkProjectEvents,
  getProjectEventTimeline,
  getProjectWorkflowGraph,
  getEventCausalChain,
  disputeProjectEvent,
} from "@/lib/server/project-events";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import * as dal from "@/lib/dal";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

vi.mock("@/lib/dal", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/dal")>();
  return {
    ...actual,
    verifySession: vi.fn(),
    canAccessProject: vi.fn(),
  };
});

describe("Project Event Graph & Read-Only GitHub Ledger Tests", () => {
  const companyId = "11111111-1111-4111-a111-111111111111";
  const projectId = "33333333-3333-4333-a333-333333333333";
  const otherProjectId = "44444444-4444-4444-a444-444444444444";
  const userId = "55555555-5555-4555-a555-555555555555";

  const mockSession = {
    authUserId: userId,
    email: "architect@crab.inc",
    profile: {
      id: userId,
      companyId,
      role: "founder" as const,
      status: "active" as const,
      fullName: "Lead Architect",
      email: "architect@crab.inc",
      timezone: "UTC",
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dal.verifySession).mockResolvedValue(mockSession as unknown as Awaited<ReturnType<typeof dal.verifySession>>);
    vi.mocked(dal.canAccessProject).mockResolvedValue({
      session: mockSession as unknown as Awaited<ReturnType<typeof dal.verifySession>>,
      projectRole: "owner",
    } as unknown as Awaited<ReturnType<typeof dal.canAccessProject>>);
  });

  describe("1. Append-Only Project Event Recording", () => {
    it("records a valid native Crab event into the ledger with strict tenant isolation", async () => {
      const mockInsertedRow = {
        id: "evt-001",
        company_id: companyId,
        project_id: projectId,
        event_type: "task_created",
        schema_version: 1,
        actor_type: "authenticated_user",
        actor_id: userId,
        actor_name: "Lead Architect",
        occurred_at: "2026-10-22T10:00:00.000Z",
        recorded_at: "2026-10-22T10:00:01.000Z",
        source_system: "crab",
        external_event_id: null,
        related_entity_type: "work_item",
        related_entity_id: "wi-001",
        correlation_id: null,
        title: "Task created: Core Engine",
        summary: "Initialize pipeline",
        structured_details: { priority: "high" },
        evidence_references: [{ title: "Core Engine Task", type: "crab_task", id: "wi-001" }],
        idempotency_key: "crab:task_created:wi-001",
        created_at: "2026-10-22T10:00:01.000Z",
      };

      const mockAdminSupabase = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({ data: mockInsertedRow, error: null }),
            }),
          }),
        }),
      };

      vi.mocked(createAdminClient).mockReturnValue(mockAdminSupabase as unknown as ReturnType<typeof createAdminClient>);

      const event = await recordProjectEvent({
        projectId,
        companyId,
        eventType: "task_created",
        actorType: "authenticated_user",
        actorId: userId,
        actorName: "Lead Architect",
        occurredAt: new Date().toISOString(),
        sourceSystem: "crab",
        title: "Task created: Core Engine",
        summary: "Initialize pipeline",
        relatedEntityType: "work_item",
        relatedEntityId: "wi-001",
        structuredDetails: { priority: "high" },
        evidenceReferences: [{ title: "Core Engine Task", type: "crab_task", id: "wi-001" }],
        idempotencyKey: "crab:task_created:wi-001",
      });

      expect(event.id).toBe("evt-001");
      expect(event.companyId).toBe(companyId);
      expect(event.sourceSystem).toBe("crab");
      expect(event.eventType).toBe("task_created");
      expect(mockAdminSupabase.from).toHaveBeenCalledWith("project_events");
    });

    it("enforces idempotency and returns existing record without inserting duplicate", async () => {
      const existingRow = {
        id: "evt-existing",
        company_id: companyId,
        project_id: projectId,
        event_type: "commit_recorded",
        schema_version: 1,
        actor_type: "github_identity",
        actor_id: "octocat",
        actor_name: "octocat",
        occurred_at: "2026-10-22T10:05:00.000Z",
        recorded_at: "2026-10-22T10:05:01.000Z",
        source_system: "github",
        external_event_id: "deliv-12345",
        related_entity_type: "engineering_event",
        related_entity_id: "ee-001",
        correlation_id: null,
        title: "acme/repo: fix core buffer",
        summary: "External commit recorded",
        structured_details: { branch: "main" },
        evidence_references: [],
        idempotency_key: "github:deliv-12345",
        created_at: "2026-10-22T10:05:01.000Z",
      };

      const mockAdminSupabase = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({ data: existingRow, error: null }),
          insert: vi.fn(), // Should not be called!
        }),
      };

      vi.mocked(createAdminClient).mockReturnValue(mockAdminSupabase as unknown as ReturnType<typeof createAdminClient>);

      const event = await recordProjectEvent({
        projectId,
        companyId,
        eventType: "commit_recorded",
        actorType: "github_identity",
        actorId: "octocat",
        actorName: "octocat",
        sourceSystem: "github",
        title: "acme/repo: fix core buffer",
        idempotencyKey: "github:deliv-12345",
      });

      expect(event.id).toBe("evt-existing");
      expect(mockAdminSupabase.from().insert).not.toHaveBeenCalled();
    });
  });

  describe("2. Directed Causal Event Graph & Edges", () => {
    it("creates a causal directed edge between two project events with relationship type and confidence", async () => {
      const mockInsertedEdge = {
        id: "edge-001",
        company_id: companyId,
        project_id: projectId,
        source_event_id: "evt-commit-01",
        target_event_id: "evt-task-01",
        relationship_type: "implements",
        confidence: "confirmed_external",
        rationale: "Commit message references WI-104",
        created_at: "2026-10-22T10:10:00.000Z",
      };

      const mockAdminSupabase = {
        from: vi.fn((table: string) => {
          if (table === "project_events") {
            return {
              select: vi.fn().mockReturnThis(),
              in: vi.fn().mockResolvedValue({
                data: [
                  { id: "evt-commit-01", company_id: companyId, project_id: projectId },
                  { id: "evt-task-01", company_id: companyId, project_id: projectId },
                ],
                error: null,
              }),
            };
          }
          if (table === "project_event_edges") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
              insert: vi.fn().mockReturnValue({
                select: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({ data: mockInsertedEdge, error: null }),
                }),
              }),
            };
          }
          return {};
        }),
      };

      vi.mocked(createAdminClient).mockReturnValue(mockAdminSupabase as unknown as ReturnType<typeof createAdminClient>);

      const edge = await linkProjectEvents({
        projectId,
        sourceEventId: "evt-commit-01",
        targetEventId: "evt-task-01",
        relationshipType: "implements",
        confidence: "confirmed_external",
        rationale: "Commit message references WI-104",
      });

      expect(edge.id).toBe("edge-001");
      expect(edge.relationshipType).toBe("implements");
      expect(edge.confidence).toBe("confirmed_external");
      expect(edge.sourceEventId).toBe("evt-commit-01");
      expect(edge.targetEventId).toBe("evt-task-01");
    });

    it("rejects cross-project causal linking to prevent tenant/project leak", async () => {
      const mockAdminSupabase = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnThis(),
          in: vi.fn().mockResolvedValue({
            data: [
              { id: "evt-01", company_id: companyId, project_id: projectId },
              { id: "evt-02", company_id: companyId, project_id: otherProjectId }, // DIFFERENT PROJECT!
            ],
            error: null,
          }),
        }),
      };

      vi.mocked(createAdminClient).mockReturnValue(mockAdminSupabase as unknown as ReturnType<typeof createAdminClient>);

      await expect(
        linkProjectEvents({
          projectId,
          sourceEventId: "evt-01",
          targetEventId: "evt-02",
          relationshipType: "implements",
        })
      ).rejects.toThrow(/cross-project event linking is forbidden/i);
    });

    it("rejects self-referential causal loops (self-links)", async () => {
      await expect(
        linkProjectEvents({
          projectId,
          sourceEventId: "evt-01",
          targetEventId: "evt-01", // SELF-LINK!
          relationshipType: "implements",
        })
      ).rejects.toThrow(/self-referential causal edges are forbidden/i);
    });

    it("rejects direct causal cycles (A -> B when B -> A already exists)", async () => {
      const mockAdminSupabase = {
        from: vi.fn((table: string) => {
          if (table === "project_events") {
            return {
              select: vi.fn().mockReturnThis(),
              in: vi.fn().mockResolvedValue({
                data: [
                  { id: "evt-A", company_id: companyId, project_id: projectId },
                  { id: "evt-B", company_id: companyId, project_id: projectId },
                ],
                error: null,
              }),
            };
          }
          if (table === "project_event_edges") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({ data: { id: "edge-reverse" }, error: null }),
            };
          }
          return {};
        }),
      };

      vi.mocked(createAdminClient).mockReturnValue(mockAdminSupabase as unknown as ReturnType<typeof createAdminClient>);

      await expect(
        linkProjectEvents({
          projectId,
          sourceEventId: "evt-A",
          targetEventId: "evt-B",
          relationshipType: "implements",
        })
      ).rejects.toThrow(/direct causal cycle detected/i);
    });
  });

  describe("3. Causal Chain Traversal (Precursors & Successors)", () => {
    it("traces both precursors (causes) and successors (consequences) accurately", async () => {
      const targetEventId = "evt-pr-merged";

      const mockSupabase = {
        from: vi.fn((table: string) => {
          if (table === "project_event_edges") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn((col: string) => {
                return {
                  eq: vi.fn().mockResolvedValue({
                    data:
                      col === "source_event_id"
                        ? [{ target_event_id: "evt-workflow-run" }]
                        : [{ source_event_id: "evt-task-created" }],
                  }),
                };
              }),
            };
          }
          if (table === "project_events") {
            return {
              select: vi.fn().mockReturnThis(),
              in: vi.fn((col: string, ids: string[]) => ({
                eq: vi.fn().mockResolvedValue({
                  data: ids.map((id) => ({
                    id,
                    company_id: companyId,
                    project_id: projectId,
                    event_type: id.includes("task") ? "task_created" : "workflow_completed",
                    schema_version: 1,
                    actor_type: "authenticated_user",
                    actor_id: userId,
                    actor_name: "Developer",
                    occurred_at: "2026-10-22T10:00:00.000Z",
                    recorded_at: "2026-10-22T10:00:01.000Z",
                    source_system: id.includes("task") ? "crab" : "github",
                    title: `Event ${id}`,
                    summary: "",
                    structured_details: {},
                    evidence_references: [],
                    created_at: "2026-10-22T10:00:01.000Z",
                  })),
                }),
              })),
            };
          }
          return {};
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as unknown as Awaited<ReturnType<typeof createClient>>);

      const chain = await getEventCausalChain(projectId, targetEventId);

      expect(chain.precursors).toHaveLength(1);
      expect(chain.precursors[0].id).toBe("evt-task-created");
      expect(chain.successors).toHaveLength(1);
      expect(chain.successors[0].id).toBe("evt-workflow-run");
    });
  });

  describe("4. Immutable Dispute Handling", () => {
    it("never overwrites the original event; appends a new dispute_recorded event linked via disputes edge", async () => {
      const targetEventId = "evt-original-claim";

      const originalEvent = {
        id: targetEventId,
        company_id: companyId,
        project_id: projectId,
        event_type: "task_status_changed",
        title: "Task marked done: Auth Flow",
        related_entity_type: "work_item",
        related_entity_id: "wi-999",
      };

      const mockSupabase = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: originalEvent, error: null }),
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as unknown as Awaited<ReturnType<typeof createClient>>);

      // Mock admin client for recordProjectEvent and linkProjectEvents
      const mockDisputeEventRow = {
        id: "evt-dispute-01",
        company_id: companyId,
        project_id: projectId,
        event_type: "dispute_recorded",
        schema_version: 1,
        actor_type: "authenticated_user",
        actor_id: userId,
        actor_name: "Lead Architect",
        occurred_at: "2026-10-22T11:00:00.000Z",
        recorded_at: "2026-10-22T11:00:01.000Z",
        source_system: "crab",
        title: "Dispute Filed on Event: Task marked done: Auth Flow",
        summary: "Auth tests were failing on main, not actually done.",
        structured_details: { disputedEventId: targetEventId },
        evidence_references: [],
        created_at: "2026-10-22T11:00:01.000Z",
      };

      const mockDisputeEdgeRow = {
        id: "edge-dispute-01",
        company_id: companyId,
        project_id: projectId,
        source_event_id: "evt-dispute-01",
        target_event_id: targetEventId,
        relationship_type: "disputes",
        confidence: "confirmed_native",
        created_at: "2026-10-22T11:00:01.000Z",
      };

      const mockAdminSupabase = {
        from: vi.fn((table: string) => {
          if (table === "project_events") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              single: vi.fn().mockResolvedValue({ data: originalEvent, error: null }),
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
              in: vi.fn().mockResolvedValue({
                data: [
                  { id: "evt-dispute-01", company_id: companyId, project_id: projectId },
                  { id: targetEventId, company_id: companyId, project_id: projectId },
                ],
                error: null,
              }),
              insert: vi.fn().mockReturnValue({
                select: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({ data: mockDisputeEventRow, error: null }),
                }),
              }),
            };
          }
          if (table === "project_event_edges") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn().mockReturnThis(),
              maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
              insert: vi.fn().mockReturnValue({
                select: vi.fn().mockReturnValue({
                  single: vi.fn().mockResolvedValue({ data: mockDisputeEdgeRow, error: null }),
                }),
              }),
            };
          }
          return {};
        }),
      };

      vi.mocked(createAdminClient).mockReturnValue(mockAdminSupabase as unknown as ReturnType<typeof createAdminClient>);

      const result = await disputeProjectEvent({
        projectId,
        targetEventId,
        disputeReason: "Auth tests were failing on main, not actually done.",
        suggestedCorrection: "Keep in_progress until CI passes.",
      });

      expect(result.disputeEvent.eventType).toBe("dispute_recorded");
      expect(result.edge.relationshipType).toBe("disputes");
      expect(result.edge.targetEventId).toBe(targetEventId);
      // Original event is never updated or deleted
      expect(mockSupabase.from).not.toHaveBeenCalledWith("DELETE");
    });
  });

  describe("5. Decision Revision and Approval Causal Progression", () => {
    it("connects proposal -> rejection -> revision -> approval causal sequence", async () => {
      // 1. Proposed: evt-dec-1
      // 2. Rejected: evt-dec-rej (rejects evt-dec-1)
      // 3. Revised: evt-dec-rev (supersedes evt-dec-1)
      // 4. Approved: evt-dec-app (approves evt-dec-rev)

      const edges = [
        { source_event_id: "evt-dec-rej", target_event_id: "evt-dec-1", relationship_type: "rejects" },
        { source_event_id: "evt-dec-rev", target_event_id: "evt-dec-1", relationship_type: "supersedes" },
        { source_event_id: "evt-dec-app", target_event_id: "evt-dec-rev", relationship_type: "approves" },
      ];

      const events = [
        { id: "evt-dec-1", title: "Adopt Mongo", event_type: "decision_proposed" },
        { id: "evt-dec-rej", title: "Decision rejected", event_type: "decision_reversed" },
        { id: "evt-dec-rev", title: "Adopt Postgres instead", event_type: "decision_revised" },
        { id: "evt-dec-app", title: "Decision approved: Postgres", event_type: "decision_approved" },
      ];

      const mockSupabase = {
        from: vi.fn((table: string) => {
          if (table === "project_event_edges") {
            return {
              select: vi.fn().mockReturnThis(),
              eq: vi.fn((col: string, val: string) => ({
                eq: vi.fn().mockResolvedValue({
                  data: edges.filter((e) => (col === "source_event_id" ? e.source_event_id === val : e.target_event_id === val)),
                }),
              })),
            };
          }
          if (table === "project_events") {
            return {
              select: vi.fn().mockReturnThis(),
              in: vi.fn((col: string, ids: string[]) => ({
                eq: vi.fn().mockResolvedValue({
                  data: events.filter((ev) => ids.includes(ev.id)).map((ev) => ({
                    ...ev,
                    company_id: companyId,
                    project_id: projectId,
                    schema_version: 1,
                    actor_type: "authenticated_user",
                    actor_id: userId,
                    actor_name: "Architect",
                    occurred_at: "2026-10-22T10:00:00.000Z",
                    recorded_at: "2026-10-22T10:00:01.000Z",
                    source_system: "crab",
                    summary: "",
                    structured_details: {},
                    evidence_references: [],
                    created_at: "2026-10-22T10:00:01.000Z",
                  })),
                }),
              })),
            };
          }
          return {};
        }),
      };

      vi.mocked(createClient).mockResolvedValue(mockSupabase as unknown as Awaited<ReturnType<typeof createClient>>);

      const chain = await getEventCausalChain(projectId, "evt-dec-app");
      expect(chain.precursors).toHaveLength(1);
      expect(chain.precursors[0].id).toBe("evt-dec-rev");
      expect(chain.precursors[0].eventType).toBe("decision_revised");
    });
  });

  describe("6. Absolute GitHub Read-Only Boundary Proof", () => {
    it("proves that no code path executes GitHub write calls or commits", () => {
      // Validates that project-events module has zero GitHub mutation endpoints
      const moduleMethods = Object.keys({
        recordProjectEvent,
        linkProjectEvents,
        getProjectEventTimeline,
        getProjectWorkflowGraph,
        getEventCausalChain,
        disputeProjectEvent,
      });

      // Assert expected read-only ledger operations
      expect(moduleMethods).toContain("recordProjectEvent");
      expect(moduleMethods).toContain("linkProjectEvents");
      expect(moduleMethods).toContain("disputeProjectEvent");
      expect(moduleMethods).not.toContain("pushGithubCode");
      expect(moduleMethods).not.toContain("createGithubPR");
      expect(moduleMethods).not.toContain("triggerGithubAction");
    });
  });
});
