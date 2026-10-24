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

import { createAdminClient } from "@/lib/supabase/admin";
import { POST as webhookPostHandler } from "@/app/api/integrations/github/webhook/route";
import * as engineeringModule from "@/lib/server/engineering";
import { getShellContext } from "@/lib/server/shell-context";
import * as dalModule from "@/lib/dal";
import * as venturesModule from "@/lib/server/ventures";
import { proxy } from "@/proxy";
import { NextRequest } from "next/server";
import crypto from "crypto";

describe("Stage 3A Security Remediation Tests", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  // =========================================================================
  // 1. Privileged Service-Role Supabase Client & Fail-Closed Configuration
  // =========================================================================
  describe("Privileged Supabase Client (src/lib/supabase/admin.ts)", () => {
    it("fails closed and throws an error if SUPABASE_SERVICE_ROLE_KEY is missing", () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "dummy-anon-key";
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;

      expect(() => createAdminClient()).toThrow(
        "[Crab Designer Platform Security] SUPABASE_SERVICE_ROLE_KEY is not configured on this server"
      );
    });

    it("fails closed if NEXT_PUBLIC_SUPABASE_URL is missing", () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "dummy-anon-key";
      process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";

      expect(() => createAdminClient()).toThrow(
        "Missing or invalid Supabase environment configuration"
      );
    });

    it("initializes successfully when required service role configuration is provided", () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "dummy-anon-key";
      process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";

      const client = createAdminClient();
      expect(client).toBeDefined();
      expect(typeof client.from).toBe("function");
    });
  });

  // =========================================================================
  // 2. Webhook Resource Limits & Signature Verification Before Ingestion
  // =========================================================================
  describe("GitHub Webhook Resource Limits and Route Handler", () => {
    const webhookSecret = "super-secret-webhook-key-123";

    beforeEach(() => {
      process.env.GITHUB_WEBHOOK_SECRET = webhookSecret;
    });

    function createSignedRequest(
      body: string,
      headers: Record<string, string> = {},
      customSecret = webhookSecret
    ): NextRequest {
      const hmac = crypto.createHmac("sha256", customSecret);
      hmac.update(body, "utf8");
      const signature = `sha256=${hmac.digest("hex")}`;

      return new NextRequest("http://localhost:3000/api/integrations/github/webhook", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": signature,
          "x-github-event": "push",
          "x-github-delivery": "delivery-uuid-1",
          ...headers,
        },
        body,
      });
    }

    it("fails closed with 503 Service Unavailable when GITHUB_WEBHOOK_SECRET is not configured", async () => {
      delete process.env.GITHUB_WEBHOOK_SECRET;

      const req = new NextRequest("http://localhost:3000/api/integrations/github/webhook", {
        method: "POST",
        body: JSON.stringify({ repository: { owner: { login: "crab" } } }),
      });

      const response = await webhookPostHandler(req);
      expect(response.status).toBe(503);
      const json = await response.json();
      expect(json.error).toContain("GitHub webhook secret is not configured");
    });

    it("rejects oversized payloads based on Content-Length header with 413 Payload Too Large", async () => {
      const dummyBody = JSON.stringify({ ref: "refs/heads/main" });
      const req = createSignedRequest(dummyBody, {
        "content-length": (6 * 1024 * 1024).toString(), // 6MB header
      });

      const response = await webhookPostHandler(req);
      expect(response.status).toBe(413);
      const json = await response.json();
      expect(json.error).toContain("Payload exceeds maximum allowed size (5MB)");
    });

    it("rejects oversized request bodies when Content-Length is absent or spoofed with 413", async () => {
      // 5.5MB string
      const largePayload = "a".repeat(5.5 * 1024 * 1024);
      const req = new NextRequest("http://localhost:3000/api/integrations/github/webhook", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-github-event": "push",
          "x-github-delivery": "large-uuid",
        },
        body: largePayload,
      });

      const response = await webhookPostHandler(req);
      expect(response.status).toBe(413);
      const json = await response.json();
      expect(json.error).toContain("Payload exceeds maximum allowed size (5MB)");
    });

    it("rejects invalid HMAC signatures with 401 Unauthorized BEFORE invoking database ingestion", async () => {
      const processSpy = vi.spyOn(engineeringModule, "processGithubWebhook");

      const body = JSON.stringify({ repository: { name: "core-platform" } });
      const req = new NextRequest("http://localhost:3000/api/integrations/github/webhook", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": "sha256=invalidhexdigestthatdoesnotmatchanybody0000000000000000000000000",
          "x-github-event": "push",
          "x-github-delivery": "delivery-tampered",
        },
        body,
      });

      const response = await webhookPostHandler(req);
      expect(response.status).toBe(401);
      const json = await response.json();
      expect(json.error).toContain("Invalid or missing X-Hub-Signature-256");

      // Verify that NO database operation or processing occurred
      expect(processSpy).not.toHaveBeenCalled();
    });

    it("rejects malformed JSON payloads with 400 Bad Request after signature verification", async () => {
      const malformedBody = "{ invalid_json_structure: missing_quotes";
      const req = createSignedRequest(malformedBody);

      const response = await webhookPostHandler(req);
      expect(response.status).toBe(400);
      const json = await response.json();
      expect(json.error).toContain("Malformed JSON payload");
    });

    it("successfully validates HMAC signature and processes legitimate payload", async () => {
      vi.spyOn(engineeringModule, "processGithubWebhook").mockResolvedValueOnce({
        status: "processed",
        eventId: "event-123",
        deliveryId: "delivery-valid-1",
        message: "Webhook processed successfully",
      });

      const payload = {
        repository: {
          owner: { login: "crab-ecosystem" },
          name: "core-platform",
          full_name: "crab-ecosystem/core-platform",
        },
        ref: "refs/heads/main",
        commits: [{ message: "fix: update pipeline WI-104" }],
      };
      const req = createSignedRequest(JSON.stringify(payload));

      const response = await webhookPostHandler(req);
      expect(response.status).toBe(200);
      const json = await response.json();
      expect(json.status).toBe("processed");
      expect(json.eventId).toBe("event-123");
    });
  });

  // =========================================================================
  // 3. Removal of Unauthenticated Founder Fallback
  // =========================================================================
  describe("Authentication and Shell Context (src/lib/server/shell-context.ts)", () => {
    it("redirects unauthenticated visitors to /login and does NOT fabricate founder profile", async () => {
      vi.spyOn(dalModule, "verifySession").mockRejectedValue(new Error("Unauthorized: no session found"));

      await expect(getShellContext()).rejects.toThrow("NEXT_REDIRECT:/login");
      expect(mockRedirect).toHaveBeenCalledWith("/login");
    });

    it("returns verified user and scoped ventures for authenticated sessions", async () => {
      const mockSession: dalModule.AuthenticatedSession = {
        authUserId: "user-1",
        email: "alex@crab.inc",
        profile: {
          id: "user-1",
          companyId: "org-1",
          role: "founder" as const,
          status: "active",
          fullName: "Alex Vance",
          email: "alex@crab.inc",
          timezone: "America/Los_Angeles",
        },
      };

      vi.spyOn(dalModule, "verifySession").mockResolvedValue(mockSession);
      vi.spyOn(venturesModule, "getVentures").mockResolvedValue([
        {
          id: "ven-1",
          companyId: "org-1",
          name: "Venture One",
          slug: "venture-one",
          description: "Venture description",
          status: "building",
          origin: "internal",
          leadId: "user-1",
          createdAt: "",
          updatedAt: "",
        },
      ]);

      const context = await getShellContext();
      expect(context.isAuthenticated).toBe(true);
      expect(context.currentUser.id).toBe("user-1");
      expect(context.currentUser.role).toBe("founder");
      expect(context.ventures).toHaveLength(1);
    });
  });

  // =========================================================================
  // 4. Edge Proxy Route Protection (src/proxy.ts)
  // =========================================================================
  describe("Route Protection Middleware (src/proxy.ts)", () => {
    beforeEach(() => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "dummy-anon-key";
    });

    it("redirects unauthenticated requests on protected operational pages to /login", async () => {
      const req = new NextRequest("http://localhost:3000/portfolio");
      const res = await proxy(req);

      expect(res.status).toBe(307); // NextResponse.redirect default
      expect(res.headers.get("location")).toContain("/login?redirectTo=%2Fportfolio");
    });

    it("preserves public access to /login without redirection loop", async () => {
      const req = new NextRequest("http://localhost:3000/login");
      const res = await proxy(req);

      // Should not redirect to /login again
      expect(res.headers.get("location")).toBeNull();
    });

    it("preserves public access to webhook ingestion endpoint /api/integrations/github/webhook", async () => {
      const req = new NextRequest("http://localhost:3000/api/integrations/github/webhook", {
        method: "POST",
      });
      const res = await proxy(req);

      // Public integration route should proceed to route handler
      expect(res.headers.get("location")).toBeNull();
    });
  });
});
