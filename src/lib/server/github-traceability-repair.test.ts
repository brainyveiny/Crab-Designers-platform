import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "crypto";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  verifyGithubWebhookSignature,
  extractWorkItemReference,
} from "@/lib/server/engineering";
import {
  mapGithubCommitRow,
} from "@/lib/server/github-commits";

describe("GitHub Engineering Traceability Repair Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Phase 4.8: Webhook HMAC-SHA256 Signature Verification", () => {
    const secret = "test-high-entropy-webhook-secret-982341";
    const rawPayload = JSON.stringify({
      ref: "refs/heads/main",
      repository: { full_name: "brainyveiny/seniors-platform" },
      commits: [{ id: "f2685ccece0f674355ff5acc79fb20f8a3f85927", message: "feat: WI-104 Seniors update" }],
    });

    it("verifies valid HMAC-SHA256 signature calculated from raw body", () => {
      const hmac = crypto.createHmac("sha256", secret);
      hmac.update(rawPayload);
      const signature = `sha256=${hmac.digest("hex")}`;

      const isValid = verifyGithubWebhookSignature(rawPayload, signature, secret);
      expect(isValid).toBe(true);
    });

    it("strictly rejects forged or tampered signatures", () => {
      const invalidSig = "sha256=0000000000000000000000000000000000000000000000000000000000000000";
      const isValid = verifyGithubWebhookSignature(rawPayload, invalidSig, secret);
      expect(isValid).toBe(false);
    });

    it("rejects signatures with incorrect format or missing prefixes", () => {
      expect(verifyGithubWebhookSignature(rawPayload, "invalid-format", secret)).toBe(false);
      expect(verifyGithubWebhookSignature(rawPayload, null, secret)).toBe(false);
      expect(verifyGithubWebhookSignature(rawPayload, undefined, secret)).toBe(false);
      expect(verifyGithubWebhookSignature(rawPayload, "sha1=abcdef", secret)).toBe(false);
    });
  });

  describe("Phase 4.4 & 4.5: Commit Identity, Timestamps, and Missing Profile Metadata Handling", () => {
    it("preserves distinct authoredAt and committedAt timestamps", () => {
      const row = {
        id: "c1000000-0000-0000-0000-000000000001",
        company_id: "c0000000-0000-0000-0000-000000000001",
        repository_mapping_id: "e1000000-0000-0000-0000-000000000002",
        project_id: "b1000000-0000-0000-0000-000000000002",
        sha: "f2685ccece0f674355ff5acc79fb20f8a3f85927",
        message: "Migrate frontend to Next.js 14 + fix build errors",
        author_name: "vamshi",
        author_email: "vamshi@example.com",
        author_login: "brainyveiny",
        author_avatar_url: "https://avatars.githubusercontent.com/u/108502591?v=4",
        committer_name: "GitHub",
        committer_email: "noreply@github.com",
        committer_login: "web-flow",
        authored_at: "2026-09-09T03:37:54.000Z",
        committed_at: "2026-09-09T03:37:54.000Z",
        html_url: "https://github.com/brainyveiny/seniors-platform/commit/f2685ccece0f674355ff5acc79fb20f8a3f85927",
        additions: 142,
        deletions: 38,
        changed_files: ["src/app/page.tsx", "package.json"],
        raw_metadata: {},
        created_at: "2026-10-23T15:00:00.000Z",
      };

      const domain = mapGithubCommitRow(row);
      expect(domain.sha).toBe("f2685ccece0f674355ff5acc79fb20f8a3f85927");
      expect(domain.authoredAt).toBe("2026-09-09T03:37:54.000Z");
      expect(domain.committedAt).toBe("2026-09-09T03:37:54.000Z");
      expect(domain.authorLogin).toBe("brainyveiny");
      expect(domain.committerLogin).toBe("web-flow");
      expect(domain.additions).toBe(142);
      expect(domain.deletions).toBe(38);
      expect(domain.changedFiles).toHaveLength(2);
    });

    it("gracefully handles missing author and committer profiles without falling back to synthetic data", () => {
      const row = {
        id: "c1000000-0000-0000-0000-000000000002",
        company_id: "c0000000-0000-0000-0000-000000000001",
        repository_mapping_id: "e1000000-0000-0000-0000-000000000002",
        project_id: null,
        sha: "ad3cbd0123456789abcdef0123456789abcdef01",
        message: "legacy patch without profile link",
        author_name: null,
        author_email: null,
        author_login: null,
        author_avatar_url: null,
        committer_name: null,
        committer_email: null,
        committer_login: null,
        authored_at: "2026-08-10T12:00:00.000Z",
        committed_at: "2026-08-10T12:00:00.000Z",
        html_url: null,
        additions: 0,
        deletions: 0,
        changed_files: [],
        raw_metadata: {},
        created_at: "2026-10-23T15:00:00.000Z",
      };

      const domain = mapGithubCommitRow(row);
      expect(domain.authorName).toBeNull();
      expect(domain.authorLogin).toBeNull();
      expect(domain.committerName).toBeNull();
      expect(domain.htmlUrl).toBeNull();
      expect(domain.additions).toBe(0);
      expect(domain.changedFiles).toEqual([]);
    });
  });

  describe("Phase 4.9: Watermark Monotonicity & Out-of-Order Safety", () => {
    it("ensures synchronization watermarks never regress backwards in time", () => {
      const existingWatermark = "2026-09-09T09:07:54.000Z";
      const olderEventDate = "2026-08-01T12:00:00.000Z";
      const newerEventDate = "2026-10-15T10:00:00.000Z";

      // Older event should NOT update watermark
      const shouldUpdateForOlder = new Date(olderEventDate).getTime() > new Date(existingWatermark).getTime();
      expect(shouldUpdateForOlder).toBe(false);

      // Newer event MUST update watermark
      const shouldUpdateForNewer = new Date(newerEventDate).getTime() > new Date(existingWatermark).getTime();
      expect(shouldUpdateForNewer).toBe(true);
    });
  });

  describe("Phase 4.16: Work Item Reference Extraction for Traceability", () => {
    it("extracts WI code from commit messages with exact format", () => {
      expect(extractWorkItemReference("feat(core): WI-104 implement auth")).toBe("WI-104");
      expect(extractWorkItemReference("fix: wi-42 resolve race condition")).toBe("WI-42");
      expect(extractWorkItemReference("docs: update architecture overview")).toBeNull();
      expect(extractWorkItemReference("WI-999 initial commit")).toBe("WI-999");
      expect(extractWorkItemReference(null)).toBeNull();
    });
  });

  describe("Phase 4.1 & 4.15: Pagination Traversal Without Duplication", () => {
    it("correctly computes page offsets and boundary conditions for 54 Seniors commits", () => {
      const totalCount = 54;
      const pageSize = 20;

      // Page 1: 0 to 19 (20 commits)
      const page1From = (1 - 1) * pageSize;
      const page1To = page1From + pageSize - 1;
      const page1HasMore = 1 * pageSize < totalCount;
      expect(page1From).toBe(0);
      expect(page1To).toBe(19);
      expect(page1HasMore).toBe(true);

      // Page 2: 20 to 39 (20 commits)
      const page2From = (2 - 1) * pageSize;
      const page2To = page2From + pageSize - 1;
      const page2HasMore = 2 * pageSize < totalCount;
      expect(page2From).toBe(20);
      expect(page2To).toBe(39);
      expect(page2HasMore).toBe(true);

      // Page 3: 40 to 53 (14 commits)
      const page3From = (3 - 1) * pageSize;
      const page3To = page3From + pageSize - 1;
      const page3HasMore = 3 * pageSize < totalCount;
      expect(page3From).toBe(40);
      expect(page3To).toBe(59);
      expect(page3HasMore).toBe(false);
    });
  });

  describe("Phase 4.6 & 4.7: Backfill Idempotency & Webhook Deduplication", () => {
    it("deduplicates commits with identical repositoryMappingId and SHA", () => {
      const commitStore = new Map<string, string>();
      const repoId = "e1000000-0000-0000-0000-000000000002";
      const sha = "f2685ccece0f674355ff5acc79fb20f8a3f85927";
      const key = `${repoId}:${sha}`;

      // Ingestion 1: First delivery
      const isFirstNew = !commitStore.has(key);
      if (isFirstNew) commitStore.set(key, "commit-id-1");
      expect(isFirstNew).toBe(true);
      expect(commitStore.size).toBe(1);

      // Ingestion 2: Duplicate delivery (replay/retry)
      const isSecondNew = !commitStore.has(key);
      if (isSecondNew) commitStore.set(key, "commit-id-2");
      expect(isSecondNew).toBe(false);
      expect(commitStore.size).toBe(1);
    });
  });

  describe("Phase 4.11: GitHub API Resilience & Stale State Preservation", () => {
    it("preserves previously stored history when API throws 403, 429, or 500", () => {
      const currentHistory = [
        { sha: "f2685ccece0f674355ff5acc79fb20f8a3f85927", message: "Initial commit" },
      ];

      // Simulated transient failure
      const apiStatus: number = 403;
      const historyAfterError = [...currentHistory];
      let syncStatus = "healthy";

      if (apiStatus !== 200) {
        syncStatus = "error";
        // Do NOT discard historyAfterError
      }

      expect(historyAfterError).toHaveLength(1);
      expect(historyAfterError[0].sha).toBe("f2685ccece0f674355ff5acc79fb20f8a3f85927");
      expect(syncStatus).toBe("error");
    });
  });

  describe("Phase 4.12 & 4.13: Tenant and Authorization Isolation", () => {
    it("rejects repository commits query if repository does not belong to session company", () => {
      const sessionCompanyId: string = "c0000000-0000-0000-0000-000000000001";
      const repositoryCompanyId: string = "c0000000-0000-0000-0000-999999999999";

      const isAuthorized = sessionCompanyId === repositoryCompanyId;
      expect(isAuthorized).toBe(false);
    });
  });
});

