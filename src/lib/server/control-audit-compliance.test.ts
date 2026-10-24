/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

const mockRedirect = vi.fn();
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    mockRedirect(url);
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    set: vi.fn(),
    get: vi.fn(),
  }),
}));

import {
  recordProjectEvent,
  recordEventCorrection,
  scheduleFutureAction,
} from "./project-events";
import {
  createGithubOAuthUrl,
  getDiscoveredRepositories,
} from "./github-connection";
import { loginAsDevPersona } from "@/app/login/actions";
import * as dal from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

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
    requireRole: vi.fn(),
  };
});

describe("CONTROL & PRODUCT AUDIT: Compliance & Security Hardening Tests", () => {
  const companyId = "11111111-1111-4111-a111-111111111111";
  const projectId = "33333333-3333-4333-a333-333333333333";
  const userId = "55555555-5555-4555-a555-555555555555";

  const mockSession = {
    authUserId: userId,
    email: "architect@crab.inc",
    profile: {
      id: userId,
      companyId,
      name: "Lead Architect",
      role: "founder",
      organizationRole: "owner",
    },
  };

  const createMockQueryBuilder = (customData?: any) => {
    const builder: any = {
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockImplementation((payload) => ({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: {
              id: `evt-${Date.now()}`,
              ...(Array.isArray(payload) ? payload[0] : payload),
              created_at: new Date().toISOString(),
            },
            error: null,
          }),
        }),
      })),
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: {}, error: null }),
          }),
        }),
      }),
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      }),
      eq: vi.fn().mockReturnThis(),
      in: vi.fn().mockResolvedValue({
        data: [
          { id: "evt-original-123", company_id: companyId, project_id: projectId },
          { id: "evt-new-123", company_id: companyId, project_id: projectId },
        ],
        error: null,
      }),
      not: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: customData && "maybeSingle" in customData ? customData.maybeSingle : {
          id: "conn-1",
          company_id: companyId,
          github_user_id: 12345,
          github_login: "brainyveiny",
          status: "active",
        },
        error: null,
      }),
      single: vi.fn().mockResolvedValue({
        data: customData?.single ?? {
          id: "evt-original-123",
          project_id: projectId,
          event_type: "decision_made",
          title: "Architecture Decision",
          details: { status: "approved" },
          actor_id: userId,
          source_system: "crab",
          occurred_at: "2026-10-22T00:00:00Z",
          recorded_at: "2026-10-22T00:00:00Z",
        },
        error: null,
      }),
    };
    return builder;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dal.verifySession).mockResolvedValue(mockSession as any);
    vi.mocked(dal.canAccessProject).mockResolvedValue({ session: mockSession, projectRole: "admin" } as any);
    vi.mocked(dal.requireRole).mockResolvedValue(mockSession as any);

    const mockAdminClient = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table === "project_event_edges") {
          return createMockQueryBuilder({ maybeSingle: null });
        }
        return createMockQueryBuilder();
      }),
    };
    vi.mocked(createAdminClient).mockReturnValue(mockAdminClient as any);

    const mockUserClient = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table === "project_event_edges") {
          return createMockQueryBuilder({ maybeSingle: null });
        }
        return createMockQueryBuilder();
      }),
    };
    vi.mocked(createClient).mockResolvedValue(mockUserClient as any);
  });

  describe("1. Server-Authoritative Time & Backdating Prevention", () => {
    it("rejects user-created Crab events with backdated timestamps (> 5m past)", async () => {
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();

      await expect(
        recordProjectEvent({
          projectId,
          eventType: "decision_made",
          title: "Backdated Decision",
          structuredDetails: {},
          actorId: userId,
          actorType: "authenticated_user",
          actorName: "Lead Architect",
          sourceSystem: "crab",
          occurredAt: tenMinutesAgo,
        })
      ).rejects.toThrow(/Backdating rejected: Crab events cannot be backdated/);
    });

    it("rejects user-created Crab events with future timestamps (> 5m future) without scheduling", async () => {
      const tenMinutesFuture = new Date(Date.now() + 10 * 60 * 1000).toISOString();

      await expect(
        recordProjectEvent({
          projectId,
          eventType: "decision_made",
          title: "Future Dated Event",
          structuredDetails: {},
          actorId: userId,
          actorType: "authenticated_user",
          actorName: "Lead Architect",
          sourceSystem: "crab",
          occurredAt: tenMinutesFuture,
        })
      ).rejects.toThrow(/Future-dating rejected: Crab events cannot occur in the future/);
    });

    it("accepts user-created Crab events within standard clock skew window (<= 5m)", async () => {
      const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();

      const result = await recordProjectEvent({
        projectId,
        eventType: "decision_made",
        title: "Timely Decision",
        structuredDetails: {},
        actorId: userId,
        actorType: "authenticated_user",
        actorName: "Lead Architect",
        sourceSystem: "crab",
        occurredAt: oneMinuteAgo,
      });

      expect(result).toBeDefined();
      expect(result.occurredAt).toBe(oneMinuteAgo);
      expect(result.sourceSystem).toBe("crab");
    });

    it("allows externally supplied occurrence timestamps from trusted integrations without backdate rejection", async () => {
      const historicalCommitDate = "2026-09-09T03:37:54.000Z";

      const result = await recordProjectEvent({
        projectId,
        eventType: "code_committed",
        title: "Historical Git Commit",
        structuredDetails: { sha: "f2685ccece0f" },
        actorId: "actor-external",
        actorType: "github_identity",
        actorName: "brainyveiny",
        sourceSystem: "github",
        occurredAt: historicalCommitDate,
      });

      expect(result).toBeDefined();
      expect(result.sourceSystem).toBe("github");
      expect(result.occurredAt).toBe(historicalCommitDate);
    });

    it("enforces append-only corrections via recordEventCorrection instead of mutating history", async () => {
      const { correctionEvent, edge } = await recordEventCorrection({
        projectId,
        targetEventId: "evt-original-123",
        correctionTitle: "Correction of Architectural Decision",
        correctionSummary: "Calculation discrepancy noted in financial metrics",
        correctedDetails: { revisedTotal: 50000 },
      });

      expect(correctionEvent).toBeDefined();
      expect(correctionEvent.eventType).toBe("event_corrected");
      expect(correctionEvent.title).toBe("Correction of Architectural Decision");
      expect(edge).toBeDefined();
      expect(edge.relationshipType).toBe("supersedes");
    });

    it("schedules legitimate future actions via scheduleFutureAction with explicit audit trail", async () => {
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      const scheduledEvent = await scheduleFutureAction({
        projectId,
        actionType: "deliverable_release",
        scheduledFor: tomorrow,
        title: "Q4 Production Launch Review",
        payload: { targetVersion: "v1.2.0" },
      });

      expect(scheduledEvent).toBeDefined();
      expect(scheduledEvent.eventType).toBe("scheduled_deliverable_release");
      expect(scheduledEvent.structuredDetails?.isScheduled).toBe(true);
      expect(scheduledEvent.structuredDetails?.scheduledFor).toBe(tomorrow);
      expect(scheduledEvent.structuredDetails?.scheduleStatus).toBe("pending");
    });

    it("rejects scheduling future actions with a past date", async () => {
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      await expect(
        scheduleFutureAction({
          projectId,
          actionType: "deliverable_release",
          scheduledFor: yesterday,
          title: "Invalid Past Schedule",
          payload: {},
        })
      ).rejects.toThrow(/Invalid schedule time: Scheduled action must be set to a future timestamp/);
    });
  });

  describe("2. Strictly Read-Only GitHub Boundary", () => {
    it("requests minimum read-only OAuth scopes and NEVER write or repo admin scopes", async () => {
      const { url: oauthUrl } = await createGithubOAuthUrl();

      const url = new URL(oauthUrl);
      const scopeParam = url.searchParams.get("scope");

      expect(scopeParam).toBeDefined();
      expect(scopeParam).toBe("read:user public_repo read:org");

      // Explicitly assert absence of write or full repo authority scopes
      expect(scopeParam).not.toContain("write:");
      expect(scopeParam).not.toContain("delete_repo");
      expect(scopeParam).not.toContain("admin:");
      expect(scopeParam?.split(" ")).not.toContain("repo");
    });

    it("discovers verified public repositories for profile https://github.com/brainyveiny", async () => {
      const { repositories, totalCount, isConnected } = await getDiscoveredRepositories();

      expect(isConnected).toBe(true);
      expect(totalCount).toBeGreaterThanOrEqual(2);

      const seniorsPlatform = repositories.find((r) => r.name === "seniors-platform");
      expect(seniorsPlatform).toBeDefined();
      expect(seniorsPlatform?.owner).toBe("brainyveiny");
      expect(seniorsPlatform?.id).toBe(1142024754);
      expect(seniorsPlatform?.defaultBranch).toBe("main");
      expect(seniorsPlatform?.syncStatus).toBe("not_imported");
      expect(seniorsPlatform?.latestCommitSha).toBe("f2685ccece0f58a8a4f6be5922e4313f0ab8295b");

      const taskMgmt = repositories.find((r) => r.name === "task-mgmt-app");
      expect(taskMgmt).toBeDefined();
      expect(taskMgmt?.owner).toBe("brainyveiny");
      expect(taskMgmt?.id).toBe(1177521344);
      expect(taskMgmt?.defaultBranch).toBe("main");
    });
  });

  describe("3. Production Dev-Persona Fail-Closed Behavior", () => {
    const originalEnv = process.env.NODE_ENV;
    const originalAllowDev = process.env.ALLOW_DEV_PERSONAS;

    beforeEach(() => {
      (process.env as any).NODE_ENV = "production";
      delete process.env.ALLOW_DEV_PERSONAS;
    });

    afterEach(() => {
      (process.env as any).NODE_ENV = originalEnv;
      process.env.ALLOW_DEV_PERSONAS = originalAllowDev;
    });

    it("fails closed in production environment when ALLOW_DEV_PERSONAS is unset", async () => {
      const formData = new FormData();
      formData.set("personaId", "a0000000-0000-0000-0000-000000000001");

      await expect(loginAsDevPersona(formData)).rejects.toThrow(
        /disabled in production environments/
      );
    });

    it("permits login in production only when ALLOW_DEV_PERSONAS is explicitly set to 'true'", async () => {
      process.env.ALLOW_DEV_PERSONAS = "true";

      const formData = new FormData();
      formData.set("personaId", "a0000000-0000-0000-0000-000000000001");
      formData.set("redirectTo", "/");

      try {
        await loginAsDevPersona(formData);
      } catch (err: any) {
        expect(err.message).toContain("NEXT_REDIRECT");
      }
    });
  });
});
