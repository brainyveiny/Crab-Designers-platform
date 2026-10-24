import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  createCompanyObjective,
  updateCompanyObjective,
  deleteCompanyObjective,
} from "@/lib/server/pulse";
import { linkVentureToObjective } from "@/lib/server/ventures";
import {
  verifyGithubWebhookSignature,
  extractWorkItemReference,
  processGithubWebhook,
  createRepositoryMapping,
} from "@/lib/server/engineering";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ForbiddenError } from "@/lib/dal";
import crypto from "crypto";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

describe("Crab Designer Platform — Stage 3A: Strategy Management & GitHub Evidence Tests", () => {
  const companyCrab = "11111111-1111-4111-a111-111111111111";
  const companyCompetitor = "22222222-2222-4222-a222-222222222222";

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

  interface MockState {
    filters: Record<string, unknown>;
    operation: "select" | "insert" | "update" | "delete";
    insertPayload: Record<string, unknown> | null;
    updatePayload: Record<string, unknown> | null;
  }

  interface MockQueryBuilder {
    select: ReturnType<typeof vi.fn>;
    insert: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    eq: ReturnType<typeof vi.fn>;
    order: ReturnType<typeof vi.fn>;
    limit: ReturnType<typeof vi.fn>;
    ilike: ReturnType<typeof vi.fn>;
    single: ReturnType<typeof vi.fn>;
    maybeSingle: ReturnType<typeof vi.fn>;
    then: (resolve: (value: unknown) => void, reject?: (reason: unknown) => void) => Promise<unknown>;
  }

  interface MockSupabaseClient {
    auth: {
      getUser: ReturnType<typeof vi.fn>;
    };
    from: ReturnType<typeof vi.fn>;
  }

  let mockSupabase: MockSupabaseClient;

  function createQueryBuilder(table: string): MockQueryBuilder {
    const state: MockState = {
      filters: {},
      operation: "select",
      insertPayload: null,
      updatePayload: null,
    };

    const resolveResult = async () => {
      if (table === "users") {
        if (state.filters.id === mockCreatorUser.id) {
          return { data: mockCreatorProfile, error: null };
        }
        return { data: mockFounderProfile, error: null };
      }

      if (table === "venture_members") {
        return { data: { role: "lead" }, error: null };
      }

      if (table === "company_objectives") {
        if (state.operation === "insert") {
          return {
            data: {
              id: "obj-101",
              company_id: companyCrab,
              title: state.insertPayload?.title || "Scale Creator Intake",
              description: state.insertPayload?.description || "Bring 10 creator ventures into Crab",
              time_horizon: state.insertPayload?.time_horizon || "Q4 2026",
              status: state.insertPayload?.status || "active",
              priority: state.insertPayload?.priority || "critical",
              target_metric: state.insertPayload?.target_metric || "10 active ventures",
              current_metric_value: null,
              owner_id: mockFounderUser.id,
              created_at: "2026-10-22T00:00:00Z",
              updated_at: "2026-10-22T00:00:00Z",
            },
            error: null,
          };
        }
        if (state.operation === "update") {
          return {
            data: {
              id: state.filters.id || "obj-101",
              company_id: companyCrab,
              title: state.updatePayload?.title || "Scale Creator Intake (Updated)",
              description: state.updatePayload?.description || "Updated description",
              time_horizon: state.updatePayload?.time_horizon || "Q1 2027",
              status: state.updatePayload?.status || "active",
              priority: state.updatePayload?.priority || "high",
              target_metric: state.updatePayload?.target_metric || "15 active ventures",
              current_metric_value: null,
              owner_id: mockFounderUser.id,
              created_at: "2026-10-22T00:00:00Z",
              updated_at: "2026-10-22T00:00:00Z",
            },
            error: null,
          };
        }
        if (state.operation === "delete") {
          return { data: null, error: null };
        }
        // Select
        if (state.filters.id === "obj-foreign-tenant") {
          return { data: null, error: null };
        }
        return {
          data: {
            id: state.filters.id || "obj-101",
            company_id: companyCrab,
            title: "Scale Creator Intake",
          },
          error: null,
        };
      }

      if (table === "ventures") {
        if (state.operation === "update") {
          return {
            data: {
              id: state.filters.id || "ven-same-org",
              company_id: companyCrab,
              name: "Crab Studio Core",
              slug: "crab-core",
              status: "building",
              origin: "internal",
              lead_id: mockFounderUser.id,
              objective_id: state.updatePayload?.objective_id,
              created_at: "2026-10-22T00:00:00Z",
              updated_at: "2026-10-22T00:00:00Z",
            },
            error: null,
          };
        }
        if (state.filters.id === "ven-cross-org") {
          return {
            data: {
              id: "ven-cross-org",
              company_id: companyCompetitor,
              name: "Foreign",
              slug: "foreign",
              status: "active",
              origin: "creator",
              lead_id: "other-user",
            },
            error: null,
          };
        }
        return {
          data: {
            id: state.filters.id || "ven-same-org",
            company_id: companyCrab,
            name: "Crab Studio Core",
            slug: "crab-core",
            status: "building",
            origin: "internal",
            lead_id: mockFounderUser.id,
            objective_id: null,
            created_at: "2026-10-22T00:00:00Z",
            updated_at: "2026-10-22T00:00:00Z",
          },
          error: null,
        };
      }

      if (table === "github_repository_mappings") {
        if (state.operation === "insert") {
          return {
            data: {
              id: "mapping-1",
              company_id: companyCrab,
              venture_id: state.insertPayload?.venture_id,
              project_id: state.insertPayload?.project_id || null,
              repository_owner: state.insertPayload?.repository_owner,
              repository_name: state.insertPayload?.repository_name,
              status: "active",
              auto_milestone_rules: state.insertPayload?.auto_milestone_rules || {
                auto_close_milestones: false,
              },
              created_at: "2026-10-22T00:00:00Z",
              updated_at: "2026-10-22T00:00:00Z",
            },
            error: null,
          };
        }
        if (
          state.filters.repository_owner === "crab-ecosystem" &&
          state.filters.repository_name === "core-platform"
        ) {
          return {
            data: {
              id: "mapping-1",
              company_id: companyCrab,
              venture_id: "ven-same-org",
              project_id: "proj-101",
              repository_owner: "crab-ecosystem",
              repository_name: "core-platform",
              status: "active",
              auto_milestone_rules: { auto_close_milestones: false },
              created_at: "2026-10-22T00:00:00Z",
              updated_at: "2026-10-22T00:00:00Z",
            },
            error: null,
          };
        }
        return { data: null, error: null };
      }

      if (table === "engineering_events") {
        if (state.operation === "insert") {
          if (state.insertPayload?.delivery_id === "delivery-concurrent-race") {
            return {
              data: null,
              error: {
                code: "23505",
                message: "duplicate key value violates unique constraint uq_engineering_delivery",
              },
            };
          }
          if (state.insertPayload?.delivery_id === "delivery-db-failure") {
            return {
              data: null,
              error: {
                code: "08006",
                message: "database connection terminated unexpectedly",
              },
            };
          }
          return {
            data: {
              id: "event-new-1",
              company_id: companyCrab,
              delivery_id: state.insertPayload?.delivery_id || "delivery-unique-456",
              event_type: "push",
              action: "pushed",
            },
            error: null,
          };
        }
        if (state.filters.delivery_id === "delivery-duplicate-123") {
          return { data: { id: "existing-event-1" }, error: null };
        }
        return { data: null, error: null };
      }

      if (table === "work_items") {
        return { data: { id: "wi-104", status: "in_progress" }, error: null };
      }

      if (table === "audit_logs") {
        return { data: null, error: null };
      }

      return { data: [], error: null };
    };

    const builder: MockQueryBuilder = {
      select: vi.fn().mockImplementation(() => builder),
      insert: vi.fn().mockImplementation((payload: Record<string, unknown>) => {
        state.operation = "insert";
        state.insertPayload = payload;
        return builder;
      }),
      update: vi.fn().mockImplementation((payload: Record<string, unknown>) => {
        state.operation = "update";
        state.updatePayload = payload;
        return builder;
      }),
      delete: vi.fn().mockImplementation(() => {
        state.operation = "delete";
        return builder;
      }),
      eq: vi.fn().mockImplementation((col: string, val: unknown) => {
        state.filters[col] = val;
        return builder;
      }),
      order: vi.fn().mockImplementation(() => builder),
      limit: vi.fn().mockImplementation(() => builder),
      ilike: vi.fn().mockImplementation(() => builder),
      single: vi.fn().mockImplementation(() => resolveResult()),
      maybeSingle: vi.fn().mockImplementation(() => resolveResult()),
      then: (resolve: (value: unknown) => void, reject?: (reason: unknown) => void) =>
        resolveResult().then(resolve, reject),
    };

    return builder;
  }

  beforeEach(() => {
    vi.clearAllMocks();

    mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: mockFounderUser },
          error: null,
        }),
      },
      from: vi.fn((table: string) => createQueryBuilder(table)),
    };

    (createClient as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockSupabase);
    (createAdminClient as unknown as ReturnType<typeof vi.fn>).mockReturnValue(mockSupabase);
  });

  // ==========================================
  // 1. Strategic Objective Management
  // ==========================================
  describe("Strategy Management (Stage 2)", () => {
    it("creates an objective with priority and verifies fields", async () => {
      const obj = await createCompanyObjective({
        title: "Scale Creator Intake",
        description: "Bring 10 creator ventures into Crab",
        timeHorizon: "Q4 2026",
        priority: "critical",
        status: "active",
        targetMetric: "10 active ventures",
      });

      expect(obj.title).toBe("Scale Creator Intake");
      expect(obj.priority).toBe("critical");
      expect(obj.status).toBe("active");
    });

    it("updates an objective priority and details", async () => {
      const updated = await updateCompanyObjective("obj-101", {
        title: "Scale Creator Intake (Updated)",
        priority: "high",
        timeHorizon: "Q1 2027",
      });

      expect(updated.title).toBe("Scale Creator Intake (Updated)");
      expect(updated.priority).toBe("high");
      expect(updated.timeHorizon).toBe("Q1 2027");
    });

    it("deletes an objective and unlinks associated ventures", async () => {
      const result = await deleteCompanyObjective("obj-101");
      expect(result.success).toBe(true);
      expect(mockSupabase.from).toHaveBeenCalledWith("company_objectives");
      expect(mockSupabase.from).toHaveBeenCalledWith("ventures");
      expect(mockSupabase.from).toHaveBeenCalledWith("audit_logs");
    });

    it("rejects unauthorized objective creation by creator role", async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockCreatorUser },
        error: null,
      });

      await expect(
        createCompanyObjective({
          title: "Creator Hacking Strategy",
          timeHorizon: "Q4 2026",
          status: "active",
          priority: "critical",
        })
      ).rejects.toThrow(ForbiddenError);
    });
  });

  // ==========================================
  // 2. Venture-Objective Linking & Isolation
  // ==========================================
  describe("Venture-Objective Linking & Tenant Isolation", () => {
    it("allows authorized founder to link a venture to an objective within the same company", async () => {
      const result = await linkVentureToObjective("ven-same-org", "obj-101");
      expect(result.id).toBe("ven-same-org");
      expect(mockSupabase.from).toHaveBeenCalledWith("ventures");
    });

    it("rejects cross-organization venture-objective linking", async () => {
      await expect(
        linkVentureToObjective("ven-same-org", "obj-foreign-tenant")
      ).rejects.toThrow("Strategic objective not found or belongs to another organization.");
    });
  });

  // ==========================================
  // 3. GitHub Webhook Cryptographic Verification
  // ==========================================
  describe("GitHub Webhook Cryptographic Signature Verification", () => {
    const testSecret = "super-secret-crab-hq-token-2026";
    const rawPayload = JSON.stringify({
      action: "pushed",
      repository: { name: "core-platform", owner: { login: "crab-ecosystem" } },
    });

    it("verifies valid HMAC-SHA256 signature", () => {
      const hmac = crypto.createHmac("sha256", testSecret).update(rawPayload).digest("hex");
      const validHeader = `sha256=${hmac}`;

      const isValid = verifyGithubWebhookSignature(rawPayload, validHeader, testSecret);
      expect(isValid).toBe(true);
    });

    it("rejects tampered raw payload", () => {
      const hmac = crypto.createHmac("sha256", testSecret).update(rawPayload).digest("hex");
      const validHeader = `sha256=${hmac}`;

      const tamperedPayload = rawPayload + " "; // modified
      const isValid = verifyGithubWebhookSignature(tamperedPayload, validHeader, testSecret);
      expect(isValid).toBe(false);
    });

    it("rejects invalid signature header", () => {
      const badHeader = "sha256=badf00dbadf00dbadf00dbadf00dbadf00dbadf00dbadf00dbadf00dbadf00d";
      const isValid = verifyGithubWebhookSignature(rawPayload, badHeader, testSecret);
      expect(isValid).toBe(false);
    });

    it("rejects non-sha256 prefixes and malformed signature headers", () => {
      expect(verifyGithubWebhookSignature(rawPayload, "sha1=abcdef", testSecret)).toBe(false);
      expect(verifyGithubWebhookSignature(rawPayload, "invalid-format-no-equals", testSecret)).toBe(false);
      expect(verifyGithubWebhookSignature(rawPayload, "sha256=too_short", testSecret)).toBe(false);
    });

    it("rejects missing signature or empty secret", () => {
      expect(verifyGithubWebhookSignature(rawPayload, null, testSecret)).toBe(false);
      expect(verifyGithubWebhookSignature(rawPayload, "sha256=123", "")).toBe(false);
    });
  });

  // ==========================================
  // 4. Traceability & Work Item Extraction
  // ==========================================
  describe("Milestone Traceability & Work Item Reference Extraction", () => {
    it("extracts work item code WI-104 correctly from commit message", () => {
      expect(extractWorkItemReference("feat(core): implement RLS isolation [WI-104]")).toBe("WI-104");
      expect(extractWorkItemReference("WI-42: add constant time verification")).toBe("WI-42");
      expect(extractWorkItemReference("merge pull request #12 (resolves wi-999)")).toBe("WI-999");
    });

    it("returns null when no work item code is present", () => {
      expect(extractWorkItemReference("chore: update README")).toBeNull();
      expect(extractWorkItemReference("fix: patch issue #123")).toBeNull();
      expect(extractWorkItemReference(null)).toBeNull();
    });
  });

  // ==========================================
  // 5. Idempotent Ingestion Engine
  // ==========================================
  describe("Idempotent Webhook Event Ingestion Engine", () => {
    it("records new push event from mapped repository with work item traceability", async () => {
      const result = await processGithubWebhook("delivery-unique-456", "push", {
        repository: { name: "core-platform", owner: { login: "crab-ecosystem" } },
        sender: { login: "octocat" },
        ref: "refs/heads/main",
        head_commit: {
          id: "c0ffee1",
          message: "feat: security hardening (WI-104)",
          url: "https://github.com/crab-ecosystem/core-platform/commit/c0ffee1",
        },
        commits: [],
      });

      expect(result.status).toBe("processed");
      expect(result.eventId).toBe("event-new-1");
      expect(mockSupabase.from).toHaveBeenCalledWith("engineering_events");
    });

    it("enforces idempotency and skips duplicate delivery IDs", async () => {
      const result = await processGithubWebhook("delivery-duplicate-123", "push", {
        repository: { name: "core-platform", owner: { login: "crab-ecosystem" } },
      });

      expect(result.status).toBe("duplicate");
      expect(result.eventId).toBe("existing-event-1");
    });

    it("enforces atomic deduplication during concurrent race conditions (PostgreSQL code 23505)", async () => {
      const result = await processGithubWebhook("delivery-concurrent-race", "push", {
        repository: { name: "core-platform", owner: { login: "crab-ecosystem" } },
        sender: { login: "octocat" },
        commits: [],
      });

      expect(result.status).toBe("duplicate");
      expect(result.message).toContain("concurrently recorded");
    });

    it("handles database failures during ingestion cleanly", async () => {
      await expect(
        processGithubWebhook("delivery-db-failure", "push", {
          repository: { name: "core-platform", owner: { login: "crab-ecosystem" } },
          sender: { login: "octocat" },
          commits: [],
        })
      ).rejects.toThrow("database connection terminated unexpectedly");
    });

    it("drops events from unmapped external repositories for tenant isolation", async () => {
      const result = await processGithubWebhook("delivery-foreign-999", "push", {
        repository: { name: "unauthorized-repo", owner: { login: "rogue-actor" } },
      });

      expect(result.status).toBe("unmapped_repository");
    });

    it("ignores unsupported events gracefully", async () => {
      const result = await processGithubWebhook("delivery-star-111", "star", {
        repository: { name: "core-platform", owner: { login: "crab-ecosystem" } },
      });

      expect(result.status).toBe("unsupported_event");
    });
  });

  // ==========================================
  // 6. Repository Mapping Authorization
  // ==========================================
  describe("Repository Mapping Authorization", () => {
    it("allows founder to create repository mapping for authorized venture", async () => {
      const mapping = await createRepositoryMapping({
        ventureId: "11111111-1111-4111-a111-111111111111",
        repositoryOwner: "crab-ecosystem",
        repositoryName: "core-platform",
        autoCloseMilestones: false,
      });

      expect(mapping.repositoryOwner).toBe("crab-ecosystem");
      expect(mapping.repositoryName).toBe("core-platform");
      expect(mapping.status).toBe("active");
    });

    it("rejects repository mapping creation by creator role", async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: mockCreatorUser },
        error: null,
      });

      await expect(
        createRepositoryMapping({
          ventureId: "11111111-1111-4111-a111-111111111111",
          repositoryOwner: "creator-studio",
          repositoryName: "secret-code",
          autoCloseMilestones: false,
        })
      ).rejects.toThrow(ForbiddenError);
    });
  });
});
