/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock server-only in Vitest test runner
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

const mockCookies = vi.fn();
vi.mock("next/headers", () => ({
  cookies: () => mockCookies(),
}));

import {
  verifySession,
  canViewEntry,
  canAccessProject,
  canAccessSubmission,
  ForbiddenError,
  NotFoundError,
  AuthenticationError,
} from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { createWorkItem } from "@/lib/server/work-items";
import { createProject } from "@/lib/server/projects";
import {
  createSubmission,
  updateSubmissionReviewStatus,
  convertSubmission,
} from "@/lib/server/submissions";
import { inviteMember } from "@/lib/server/organization";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

describe("Adversarial QA Suite — Five Attack Families & Reliability Hardening", () => {
  const originalEnv = { ...process.env };
  const mockAuthUser = { id: "usr-founder", email: "founder@crab.inc" };

  function createBaseMockSupabase(tableOverrides: Record<string, any> = {}, clientOverrides: Record<string, any> = {}) {
    return {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: mockAuthUser },
          error: null,
        }),
      },
      from: vi.fn((table: string) => {
        if (tableOverrides[table]) {
          return typeof tableOverrides[table] === "function"
            ? tableOverrides[table]()
            : tableOverrides[table];
        }
        if (table === "users") {
          return {
            select: () => ({
              eq: () => ({
                single: async () => ({
                  data: {
                    id: "usr-founder",
                    company_id: "cmp-crab-corp",
                    role: "founder",
                    status: "active",
                    name: "Founder",
                    email: "founder@crab.inc",
                  },
                  error: null,
                }),
                eq: () => ({
                  maybeSingle: async () => ({ data: null }),
                  single: async () => ({
                    data: {
                      id: "usr-founder",
                      company_id: "cmp-crab-corp",
                      role: "founder",
                      status: "active",
                    },
                    error: null,
                  }),
                }),
                maybeSingle: async () => ({ data: null }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                single: async () => ({ data: null, error: null }),
                maybeSingle: async () => ({ data: null, error: null }),
              }),
              single: async () => ({ data: null, error: null }),
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
          insert: vi.fn().mockReturnValue({
            select: () => ({
              single: async () => ({ data: { id: "mock-id" }, error: null }),
            }),
          }),
          update: () => ({
            eq: () => ({
              eq: () => ({
                is: () => ({
                  select: () => ({
                    single: async () => ({ data: { id: "mock-id" }, error: null }),
                  }),
                }),
                select: () => ({
                  single: async () => ({ data: { id: "mock-id" }, error: null }),
                }),
              }),
            }),
          }),
        };
      }),
      rpc: vi.fn().mockRejectedValue(new Error("RPC fallback")),
      ...clientOverrides,
    };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  // =========================================================================
  // FAMILY 1: Double-Clicks & Duplicate Requests
  // =========================================================================
  describe("Test Family 1: Double-Clicks and Duplicate Requests", () => {
    it("1.1 enforces idempotency on work item creation (double-click returns existing item)", async () => {
      mockCookies.mockReturnValue({
        get: (name: string) => (name === "crab_dev_user_id" ? { value: "usr-founder" } : undefined),
      });

      const existingTaskId = "11111111-1111-4111-8111-111111111111";
      const projectId = "b0000000-0000-4000-8000-000000000001";
      const idempotencyKey = "client-req-uuid-12345";

      const base = createBaseMockSupabase({
        projects: {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: projectId,
                  company_id: "cmp-crab-corp",
                  owner_id: "usr-founder",
                  visibility: "company",
                  status: "active",
                },
                error: null,
              }),
            }),
          }),
        },
        project_members: {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: null }),
              }),
            }),
          }),
        },
        project_events: {
          select: () => ({
            eq: () => ({
              eq: (col: string, val: string) => ({
                maybeSingle: async () => ({
                  data: val === idempotencyKey ? { related_entity_id: existingTaskId } : null,
                }),
              }),
            }),
          }),
        },
        work_items: {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: existingTaskId,
                  company_id: "cmp-crab-corp",
                  project_id: projectId,
                  owner_id: "usr-founder",
                  title: "Idempotent Task",
                  type: "task",
                  status: "todo",
                  priority: "medium",
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                error: null,
              }),
            }),
          }),
        },
      });

      vi.mocked(createClient).mockResolvedValue(base as any);

      // Duplicate invocation with identical idempotencyKey
      const res = await createWorkItem({
        projectId,
        title: "Idempotent Task",
        type: "task",
        status: "todo",
        priority: "medium",
        idempotencyKey,
      });

      expect(res.id).toBe(existingTaskId);
      expect(res.title).toBe("Idempotent Task");
      expect(base.from).toHaveBeenCalledWith("work_items");
    });

    it("1.2 prevents duplicate unexpired invitations to the same email via database constraint", async () => {
      mockCookies.mockReturnValue({
        get: (name: string) => (name === "crab_dev_user_id" ? { value: "usr-founder" } : undefined),
      });

      const base = createBaseMockSupabase({
        invitations: {
          insert: () => ({
            select: () => ({
              single: async () => ({
                data: null,
                error: { code: "23505", message: "duplicate key value violates unique constraint idx_invitations_active_email" },
              }),
            }),
          }),
        },
      });

      vi.mocked(createClient).mockResolvedValue(base as any);

      await expect(
        inviteMember({
          email: "colleague@company.com",
          role: "member",
        })
      ).rejects.toThrow("A pending invitation has already been sent to this email address.");
    });
  });

  // =========================================================================
  // FAMILY 2: Timeouts, Retries, and Partial Failures
  // =========================================================================
  describe("Test Family 2: Timeouts, Retries, and Partial Failures", () => {
    it("2.1 recovers gracefully from RPC timeouts by falling back safely", async () => {
      mockCookies.mockReturnValue({
        get: (name: string) => (name === "crab_dev_user_id" ? { value: "usr-founder" } : undefined),
      });

      const projectId = "b0000000-0000-4000-8000-000000000001";
      const createdItemId = "11111111-1111-4111-8111-111111111199";

      const base = createBaseMockSupabase({
        projects: {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: projectId,
                  company_id: "cmp-crab-corp",
                  owner_id: "usr-founder",
                  visibility: "company",
                  status: "active",
                },
                error: null,
              }),
            }),
          }),
        },
        project_members: {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: null }),
              }),
            }),
          }),
        },
        work_items: {
          insert: () => ({
            select: () => ({
              single: async () => ({
                data: {
                  id: createdItemId,
                  company_id: "cmp-crab-corp",
                  project_id: projectId,
                  owner_id: "usr-founder",
                  title: "Recovered Task",
                  type: "task",
                  status: "todo",
                  priority: "high",
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                error: null,
              }),
            }),
          }),
        },
      }, {
        rpc: vi.fn().mockRejectedValue(new Error("RPC Timeout 504 Gateway Timeout")),
      });

      vi.mocked(createClient).mockResolvedValue(base as any);

      const item = await createWorkItem({
        projectId,
        title: "Recovered Task",
        priority: "high",
      });

      expect(item.id).toBe(createdItemId);
      expect(item.priority).toBe("high");
      expect(base.rpc).toHaveBeenCalled();
      expect(base.from).toHaveBeenCalledWith("work_items");
    });
  });

  // =========================================================================
  // FAMILY 3: Concurrency Races & Conflicting Operations
  // =========================================================================
  describe("Test Family 3: Concurrency Races (Two Users Racing for One Resource)", () => {
    it("3.1 rejects second concurrent conversion with conflict error", async () => {
      mockCookies.mockReturnValue({
        get: (name: string) => (name === "crab_dev_user_id" ? { value: "usr-founder" } : undefined),
      });

      const submissionId = "a0000000-0000-4000-8000-000000000001";

      const base = createBaseMockSupabase({
        submissions: {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: submissionId,
                  company_id: "cmp-crab-corp",
                  submitter_id: "usr-creator",
                  reviewer_id: "usr-founder",
                  origin: "internal",
                  status: "accepted",
                  title: "Race Submission",
                  description: "Testing race",
                  converted_entity_id: null,
                  converted_entity_type: null,
                },
                error: null,
              }),
            }),
          }),
          update: () => ({
            eq: () => ({
              eq: () => ({
                is: (col: string, val: any) => ({
                  select: () => ({
                    single: async () => {
                      // Simulate that a concurrent worker won the race and converted_entity_id is no longer null!
                      return {
                        data: null,
                        error: { message: "Row violated .is('converted_entity_id', null) filter" },
                      };
                    },
                  }),
                }),
              }),
            }),
          }),
        },
        projects: {
          insert: () => ({
            select: () => ({
              single: async () => ({
                data: {
                  id: "b0000000-0000-4000-8000-000000000099",
                  company_id: "cmp-crab-corp",
                  name: "Race Submission",
                  status: "planning",
                  visibility: "company",
                  enabled_sections: [],
                },
                error: null,
              }),
            }),
          }),
        },
      });

      vi.mocked(createClient).mockResolvedValue(base as any);

      await expect(
        convertSubmission(submissionId, {
          targetType: "project",
        })
      ).rejects.toThrow(/Row violated \.is\('converted_entity_id', null\)|Conflict: submission has already been converted/);
    });

    it("3.2 rejects conflicting review decision when record was modified concurrently", async () => {
      mockCookies.mockReturnValue({
        get: (name: string) => (name === "crab_dev_user_id" ? { value: "usr-founder" } : undefined),
      });

      const submissionId = "a0000000-0000-4000-8000-000000000002";

      const base = createBaseMockSupabase({
        submissions: {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: submissionId,
                  company_id: "cmp-crab-corp",
                  submitter_id: "usr-creator",
                  reviewer_id: "usr-founder",
                  origin: "internal",
                  status: "under_review",
                  title: "Conflict Review",
                },
                error: null,
              }),
            }),
          }),
          update: () => ({
            eq: () => ({
              eq: () => ({
                eq: () => ({
                  select: () => ({
                    single: async () => {
                      // Simulate status mismatch (another reviewer accepted it simultaneously)
                      return {
                        data: null,
                        error: { message: "Optimistic lock failed: current status mismatch" },
                      };
                    },
                  }),
                }),
              }),
            }),
          }),
        },
      });

      vi.mocked(createClient).mockResolvedValue(base as any);

      await expect(
        updateSubmissionReviewStatus(submissionId, {
          status: "rejected",
          rationale: "Rejecting submission",
        })
      ).rejects.toThrow(/Optimistic lock failed|Conflict: submission was modified concurrently/);
    });
  });

  // =========================================================================
  // FAMILY 4: Authorization Bypass & Cross-Tenant Access
  // =========================================================================
  describe("Test Family 4: Authorization Bypass & Cross-Tenant Access", () => {
    it("4.1 REJECTS dev persona cookie in production mode (prevents unauthenticated founder impersonation)", async () => {
      (process.env as any).NODE_ENV = "production";
      delete process.env.ALLOW_DEV_PERSONAS;

      mockCookies.mockReturnValue({
        get: (name: string) => (name === "crab_dev_user_id" ? { value: "usr-founder" } : undefined),
      });

      const base = createBaseMockSupabase({}, {
        auth: {
          getUser: vi.fn().mockResolvedValue({
            data: { user: null },
            error: new Error("No session"),
          }),
        },
      });

      vi.mocked(createClient).mockResolvedValue(base as any);

      // In production mode without explicit ALLOW_DEV_PERSONAS, crab_dev_user_id cookie MUST BE IGNORED
      await expect(verifySession()).rejects.toThrow(AuthenticationError);
    });

    it("4.2 rejects cross-tenant access when accessing another company's submission", async () => {
      mockCookies.mockReturnValue({
        get: (name: string) => (name === "crab_dev_user_id" ? { value: "usr-founder" } : undefined),
      });

      const base = createBaseMockSupabase({
        submissions: {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: "foreign-sub-999",
                  company_id: "cmp-evil-corp", // Cross-company tenant!
                  submitter_id: "usr-foreign",
                  reviewer_id: null,
                  origin: "external",
                  status: "submitted",
                  title: "Foreign Proposal",
                },
                error: null,
              }),
            }),
          }),
        },
      });

      vi.mocked(createClient).mockResolvedValue(base as any);

      await expect(canAccessSubmission("foreign-sub-999", "view")).rejects.toThrow(
        /Cross-company submission access denied/
      );
    });

    it("4.3 blocks non-founder/admin (e.g. manager) from converting a submission to a venture", async () => {
      // Elena Rostova (synthetic manager)
      mockCookies.mockReturnValue({
        get: (name: string) =>
          name === "crab_dev_user_id" ? { value: "a0000000-0000-0000-0000-000000000002" } : undefined,
      });

      const submissionId = "a0000000-0000-4000-8000-000000000003";
      const companyId = "c0000000-0000-0000-0000-000000000001";

      const base = createBaseMockSupabase({
        submissions: {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: submissionId,
                  company_id: companyId,
                  submitter_id: "a0000000-0000-0000-0000-000000000003",
                  reviewer_id: "a0000000-0000-0000-0000-000000000002",
                  origin: "internal",
                  status: "accepted",
                  title: "Venture Upgrade",
                  converted_entity_id: null,
                  converted_entity_type: null,
                },
                error: null,
              }),
            }),
          }),
        },
      });

      vi.mocked(createClient).mockResolvedValue(base as any);

      await expect(
        convertSubmission(submissionId, {
          targetType: "venture",
        })
      ).rejects.toThrow(/Converting an opportunity into a new Venture requires Founder or Admin authorization/);
    });

    it("4.4 blocks access to project-scoped entry if user is not a member of the project", async () => {
      // Marcus Brody (synthetic member)
      mockCookies.mockReturnValue({
        get: (name: string) =>
          name === "crab_dev_user_id" ? { value: "a0000000-0000-0000-0000-000000000003" } : undefined,
      });

      const entryId = "entry-secret-project-doc";
      const projectId = "b0000000-0000-4000-8000-000000000004";
      const companyId = "c0000000-0000-0000-0000-000000000001";

      const base = createBaseMockSupabase({
        entries: {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: entryId,
                  company_id: companyId,
                  project_id: projectId,
                  author_id: "a0000000-0000-0000-0000-000000000001",
                  visibility: "project",
                },
                error: null,
              }),
            }),
          }),
        },
        projects: {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: projectId,
                  company_id: companyId,
                  owner_id: "a0000000-0000-0000-0000-000000000001",
                  visibility: "private",
                  status: "active",
                },
                error: null,
              }),
            }),
          }),
        },
        project_members: {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: null }), // Marcus has no membership
              }),
            }),
          }),
        },
      });

      vi.mocked(createClient).mockResolvedValue(base as any);

      await expect(canViewEntry(entryId)).rejects.toThrow(NotFoundError);
    });
  });

  // =========================================================================
  // FAMILY 5: Refresh, Stale State, and Event-Integrity Attacks
  // =========================================================================
  describe("Test Family 5: Refresh, Stale State, and Event-Integrity Attacks", () => {
    it("5.1 rejects invalid status replay after a proposal has already been accepted", async () => {
      mockCookies.mockReturnValue({
        get: (name: string) => (name === "crab_dev_user_id" ? { value: "usr-founder" } : undefined),
      });

      const submissionId = "sub-already-accepted-1";

      const base = createBaseMockSupabase({
        submissions: {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: submissionId,
                  company_id: "cmp-crab-corp",
                  submitter_id: "usr-creator",
                  reviewer_id: "usr-founder",
                  origin: "internal",
                  status: "accepted", // Terminal review decision already made!
                  title: "Accepted Proposal",
                },
                error: null,
              }),
            }),
          }),
        },
      });

      vi.mocked(createClient).mockResolvedValue(base as any);

      // Attempting to move accepted proposal back to under_review or rejected without state match
      await expect(
        updateSubmissionReviewStatus(submissionId, {
          status: "rejected",
          rationale: "Stale replay attack",
        })
      ).rejects.toThrow(/cannot move submission from 'accepted' to 'rejected'/);
    });
  });
});
