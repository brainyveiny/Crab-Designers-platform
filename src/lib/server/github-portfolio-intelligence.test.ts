import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  createGithubOAuthUrl,
  verifyGithubOAuthState,
} from "./github-connection";
import {
  importGithubRepository,
  extractReadmeIntelligence,
  sanitizeUntrustedMarkdown,
  redactSecrets,
  calculateTimelineMetrics,
  evaluateProjectMaturity,
  getPortfolioIntelligenceSummary,
} from "./github-sync";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import * as dalModule from "@/lib/dal";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

describe("Stage 3: GitHub Portfolio Intelligence & Account Connectors", () => {
  const companyCrab = "11111111-1111-4111-a111-111111111111";
  const mockFounderUser = { id: "user-founder-01", email: "alex@crab.inc" };
  const mockFounderProfile = {
    id: "user-founder-01",
    companyId: "11111111-1111-4111-a111-111111111111",
    company_id: "11111111-1111-4111-a111-111111111111",
    role: "founder" as const,
    status: "active" as const,
    fullName: "Alex Vance",
    email: "alex@crab.inc",
    timezone: "America/Los_Angeles",
  };

  const mockCreatorUser = { id: "user-creator-02", email: "creator@indie.studio" };
  const mockCreatorProfile = {
    id: "user-creator-02",
    companyId: "11111111-1111-4111-a111-111111111111",
    company_id: "11111111-1111-4111-a111-111111111111",
    role: "creator" as const,
    status: "active" as const,
    fullName: "Indie Creator",
    email: "creator@indie.studio",
    timezone: "UTC",
  };

  interface MockBuilder {
    select: ReturnType<typeof vi.fn>;
    insert: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    upsert: ReturnType<typeof vi.fn>;
    eq: ReturnType<typeof vi.fn>;
    not: ReturnType<typeof vi.fn>;
    order: ReturnType<typeof vi.fn>;
    limit: ReturnType<typeof vi.fn>;
    single: ReturnType<typeof vi.fn>;
    maybeSingle: ReturnType<typeof vi.fn>;
    then: ReturnType<typeof vi.fn>;
  }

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
        const filters: Record<string, unknown> = {};
        let insertData: Record<string, unknown> | null = null;
        let updateData: Record<string, unknown> | null = null;

        const builder: MockBuilder = {
          select: vi.fn().mockReturnThis(),
          insert: vi.fn().mockImplementation((payload) => {
            insertData = payload;
            return builder;
          }),
          update: vi.fn().mockImplementation((payload) => {
            updateData = payload;
            return builder;
          }),
          upsert: vi.fn().mockImplementation((payload) => {
            insertData = payload;
            return builder;
          }),
          eq: vi.fn().mockImplementation((col, val) => {
            filters[col] = val;
            return builder;
          }),
          not: vi.fn().mockReturnThis(),
          order: vi.fn().mockReturnThis(),
          limit: vi.fn().mockReturnThis(),
          single: vi.fn().mockImplementation(async () => {
            if (table === "users") {
              if (filters.id === mockCreatorUser.id) {
                return { data: mockCreatorProfile, error: null };
              }
              return { data: mockFounderProfile, error: null };
            }
            if (table === "projects") {
              if (updateData) {
                return {
                  data: {
                    id: filters.id || "proj-existing-999",
                    company_id: companyCrab,
                    name: "Old Project Name",
                    status: "active",
                    ...updateData,
                  },
                  error: null,
                };
              }
              return {
                data: insertData || {
                  id: "proj-github-1",
                  company_id: companyCrab,
                  name: "core-platform",
                  github_repo_id: 94820141,
                  github_owner: "crab-inc",
                  github_repo_name: "core-platform",
                  github_repo_url: "https://github.com/crab-inc/core-platform",
                  github_sync_status: "connected",
                  status: "active",
                },
                error: null,
              };
            }
            return { data: null, error: null };
          }),
          maybeSingle: vi.fn().mockImplementation(async () => {
            if (table === "github_account_connections") {
              return {
                data: {
                  id: "conn-1",
                  company_id: companyCrab,
                  user_id: mockFounderUser.id,
                  github_user_id: 94820141,
                  github_username: "founder-crab",
                  avatar_url: "https://github.com/founder-crab.png",
                  scopes: ["read:user", "repo", "read:org"],
                  status: "active",
                  created_at: "2026-10-22T00:00:00Z",
                  updated_at: "2026-10-22T00:00:00Z",
                },
                error: null,
              };
            }
            if (table === "projects") {
              if (filters.github_repo_id === 94820999) {
                // Existing project for rename testing
                return {
                  data: {
                    id: "proj-existing-999",
                    company_id: companyCrab,
                    name: "Old Project Name",
                    github_repo_id: 94820999,
                    github_owner: "crab-inc",
                    github_repo_name: "old-repo",
                    status: "active",
                  },
                  error: null,
                };
              }
              return { data: null, error: null };
            }
            return { data: null, error: null };
          }),
          then: vi.fn().mockImplementation((resolve) => {
            if (table === "projects") {
              return Promise.resolve({
                data: [
                  {
                    id: "proj-1",
                    github_repo_id: 94820141,
                    github_sync_status: "connected",
                    github_synced_at: new Date().toISOString(),
                  },
                ],
                error: null,
              }).then(resolve);
            }
            return Promise.resolve({ data: [], error: null }).then(resolve);
          }),
        };
        return builder;
      }),
    };

    (createClient as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockSupabase);
    (createAdminClient as unknown as ReturnType<typeof vi.fn>).mockReturnValue(mockSupabase);
  });

  // =========================================================================
  // 1. OAuth State Generation & CSRF Protection
  // =========================================================================
  describe("OAuth State Protection", () => {
    it("generates a signed OAuth URL with HMAC state parameter", async () => {
      const { url, state } = await createGithubOAuthUrl();

      expect(url).toContain("https://github.com/login/oauth/authorize");
      expect(url).toContain("scope=read%3Auser%20public_repo%20read%3Aorg");
      expect(state).toBeDefined();

      const verified = verifyGithubOAuthState(state);
      expect(verified.companyId).toBe(companyCrab);
      expect(verified.userId).toBe(mockFounderUser.id);
    });

    it("rejects tampered OAuth state parameters with signature mismatch", () => {
      expect(() =>
        verifyGithubOAuthState("invalid-base64-payload-that-has-been-tampered")
      ).toThrow("Invalid OAuth state token format.");
    });
  });

  // =========================================================================
  // 2. README Extraction, Secret Redaction & Untrusted Content Handling
  // =========================================================================
  describe("README Intelligence & Security Sanitization", () => {
    it("redacts embedded secrets from README text", () => {
      const rawText = `
# Core Microservice
Database connection: postgres://admin:superSecret123@db.prod.internal:5432/core
Deploy with token: ghp_1234567890abcdefghijklmnopqrstuvwxyzAB
AWS deployment key: AKIAIOSFODNN7EXAMPLE
`;
      const redacted = redactSecrets(rawText);

      expect(redacted).not.toContain("superSecret123");
      expect(redacted).toContain("[REDACTED_CREDENTIALS]");
      expect(redacted).not.toContain("ghp_1234567890abcdefghijklmnopqrstuvwxyzAB");
      expect(redacted).toContain("[REDACTED_GITHUB_TOKEN]");
      expect(redacted).not.toContain("AKIAIOSFODNN7EXAMPLE");
      expect(redacted).toContain("[REDACTED_AWS_KEY]");
    });

    it("sanitizes malicious script tags and javascript links", () => {
      const dirtyMarkdown = `
# My Repo
<script>alert("pwned")</script>
<iframe src="https://attacker.com"></iframe>
[Click here](javascript:alert(1))
`;
      const clean = sanitizeUntrustedMarkdown(dirtyMarkdown);

      expect(clean).not.toContain("<script>");
      expect(clean).not.toContain("<iframe>");
      expect(clean).not.toContain("javascript:alert(1)");
    });

    it("extracts structured sections from source-grounded README", () => {
      const readme = `
# Crab Designer Platform

Enterprise operating system for design decisions, venture building, and execution intelligence.

## Features
- Modular TypeScript architecture
- Integrated PostgreSQL persistence
- Automated GitHub engineering evidence

## Technology Stack
- TypeScript
- Next.js
- React
- PostgreSQL
- Tailwind CSS

## Getting Started
- Clone repository
- npm install
- npm run dev
`;
      const { summary, provenance } = extractReadmeIntelligence(readme, "crab-designer-platform");

      expect(summary.purpose).toContain("Enterprise operating system");
      expect(summary.features).toContain("Modular TypeScript architecture");
      expect(summary.techStack).toContain("TypeScript");
      expect(summary.techStack).toContain("Next.js");
      expect(summary.setupInstructions).toHaveLength(3);
      expect(provenance.sourceFiles).toContain("README.md");
      expect(provenance.confidence).toBeGreaterThanOrEqual(0.9);
    });
  });

  // =========================================================================
  // 3. Repository-to-Project Import Engine & Idempotency
  // =========================================================================
  describe("Repository Import & Idempotency", () => {
    it("imports a new GitHub repository as an individual project", async () => {
      const result = await importGithubRepository({
        githubRepoId: 94820141,
        repositoryOwner: "crab-inc",
        repositoryName: "core-platform",
        repositoryUrl: "https://github.com/crab-inc/core-platform",
        defaultBranch: "main",
        visibility: "public",
        description: "Core execution platform",
      });

      expect(result.isNew).toBe(true);
      expect(result.project.name).toBe("core-platform");
      expect(result.project.githubRepoId).toBe(94820141);
      expect(result.project.githubSyncStatus).toBe("connected");
    });

    it("handles repository renames without creating duplicate projects", async () => {
      const result = await importGithubRepository({
        githubRepoId: 94820999, // Existing repo ID
        repositoryOwner: "crab-inc",
        repositoryName: "renamed-repo",
        repositoryUrl: "https://github.com/crab-inc/renamed-repo",
        defaultBranch: "main",
        visibility: "public",
      });

      expect(result.isNew).toBe(false);
      expect(result.project.id).toBe("proj-existing-999");
    });

    it("rejects unauthorized repository import attempts by creators", async () => {
      vi.spyOn(dalModule, "requireRole").mockRejectedValueOnce(
        new dalModule.ForbiddenError("Role 'creator' is not authorized for this operation.")
      );

      await expect(
        importGithubRepository({
          githubRepoId: 94820141,
          repositoryOwner: "crab-inc",
          repositoryName: "core-platform",
          repositoryUrl: "https://github.com/crab-inc/core-platform",
        })
      ).rejects.toThrow("Role 'creator' is not authorized for this operation.");
    });
  });

  // =========================================================================
  // 4. Timeline Analytics & Maturity Assessment
  // =========================================================================
  describe("Timeline Analytics & Maturity Assessment", () => {
    it("calculates elapsed calendar days and distinct active dates accurately", () => {
      const events = [
        { createdAt: "2026-10-01T10:00:00Z", eventType: "push" },
        { createdAt: "2026-10-01T14:00:00Z", eventType: "push" }, // Same date
        { createdAt: "2026-10-05T09:00:00Z", eventType: "push" }, // Different date
        { createdAt: "2026-10-10T12:00:00Z", eventType: "pull_request" }, // Third date
      ];

      const metrics = calculateTimelineMetrics(events);

      expect(metrics.elapsedCalendarDays).toBe(9); // Oct 1 to Oct 10
      expect(metrics.activeDatesCount).toBe(3); // Oct 1, Oct 5, Oct 10
      expect(metrics.commitCount).toBe(3);
      expect(metrics.mergedPrsCount).toBe(1);
    });

    it("evaluates explainable maturity dimensions without speculative productivity claims", () => {
      const summary = {
        purpose: "Complete production application with end-to-end testing.",
        intendedUsers: ["Developers"],
        features: ["Feature A", "Feature B", "Feature C"],
        techStack: ["TypeScript", "Next.js"],
        setupInstructions: ["npm install", "npm run dev"],
        roadmap: [],
        limitations: [],
        dependencies: [],
        links: [],
      };

      const metrics = {
        firstActivityAt: "2026-10-01T00:00:00Z",
        latestActivityAt: new Date().toISOString(),
        elapsedCalendarDays: 20,
        activeDatesCount: 10,
        commitCount: 25,
        openIssuesCount: 0,
        closedIssuesCount: 4,
        openPrsCount: 0,
        mergedPrsCount: 3,
        workflowSuccessRate: 1.0,
      };

      const maturity = evaluateProjectMaturity(summary, metrics);

      expect(maturity.clarityOfPurpose).toBe("high");
      expect(maturity.documentationCompleteness).toBe("comprehensive");
      expect(maturity.ciHealth).toBe("passing");
      expect(maturity.maintenanceActivity).toBe("active");
      expect(maturity.technicalRisks).toHaveLength(0);
    });
  });

  // =========================================================================
  // 5. Portfolio Intelligence Aggregation for Company Pulse
  // =========================================================================
  describe("Company Pulse Portfolio Intelligence", () => {
    it("computes accurate aggregates from persisted records", async () => {
      const summary = await getPortfolioIntelligenceSummary();

      expect(summary.importedProjectsCount).toBe(1);
      expect(summary.activeSyncCount).toBe(1);
      expect(summary.staleSyncCount).toBe(0);
      expect(summary.errorSyncCount).toBe(0);
    });
  });
});
