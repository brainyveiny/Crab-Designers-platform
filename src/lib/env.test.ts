import { describe, it, expect } from "vitest";
import { validateEnv, clientEnvSchema } from "./env";

describe("T2.1 — Supabase Environment Configuration", () => {
  it("rejects missing NEXT_PUBLIC_SUPABASE_URL", () => {
    expect(() =>
      validateEnv({
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "valid-anon-key-12345",
      })
    ).toThrowError(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it("rejects malformed NEXT_PUBLIC_SUPABASE_URL", () => {
    expect(() =>
      validateEnv({
        NEXT_PUBLIC_SUPABASE_URL: "not-a-valid-url",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "valid-anon-key-12345",
      })
    ).toThrowError(/must be a valid URL/);
  });

  it("rejects missing or empty NEXT_PUBLIC_SUPABASE_ANON_KEY", () => {
    expect(() =>
      validateEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      })
    ).toThrowError(/NEXT_PUBLIC_SUPABASE_ANON_KEY/);
  });

  it("successfully parses valid configuration and applies default APP_URL", () => {
    const parsed = validateEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://xyzcompany.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "eyJh...anon.key",
    });

    expect(parsed.NEXT_PUBLIC_SUPABASE_URL).toBe("https://xyzcompany.supabase.co");
    expect(parsed.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe("eyJh...anon.key");
    expect(parsed.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
  });

  it("strictly excludes SUPABASE_SERVICE_ROLE_KEY from client schema", () => {
    const schemaKeys = Object.keys(clientEnvSchema.shape);
    expect(schemaKeys).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(schemaKeys).not.toContain("SERVICE_ROLE_KEY");
  });
});
