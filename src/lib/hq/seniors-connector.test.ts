import { describe, it, expect, vi } from "vitest";
import {
  DemoSeniorsAdapter,
  HttpSeniorsAdapter,
  SeniorsConnectorError,
  createSeniorsConnector,
  readConnectorConfig,
  validateSnapshot,
  type SeniorsConnectorConfig,
} from "./seniors-connector";

const cfg = (patch: Partial<SeniorsConnectorConfig>): SeniorsConnectorConfig => ({
  mode: "http", baseUrl: "https://seniors.example.com", token: "test-token",
  timeoutMs: 5000, cacheTtlMs: 60000, ...patch,
});

const livePayload = {
  source: "demo", // wire value must be ignored — adapter forces "live"
  generatedAt: "2027-01-01T09:00:00.000Z",
  totals: { schools: 1, students: 10, teachers: 2, parents: 8, schoolAdmins: 1, admissionsPending: 1, newJoins7d: 3, pilotRequestsOpen: 1 },
  usersByRole: [{ role: "student", count: 10, active7d: 9 }],
  schools: [{ id: "s1", name: "Real School", city: "Bengaluru", status: "pilot", students: 10, teachers: 2, parentsLinked: 8, lastActivityAt: "2027-01-01T08:00:00.000Z" }],
  admissions: [],
  pilotRequests: [],
  activity: [],
};

const jsonRes = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("connector config (env, no secrets in code)", () => {
  it("defaults to demo mode", () => {
    expect(readConnectorConfig({}).mode).toBe("demo");
    expect(createSeniorsConnector(readConnectorConfig({}))).toBeInstanceOf(DemoSeniorsAdapter);
  });
  it("http mode only when explicitly set, with clamped timeout/cache", () => {
    const c = readConnectorConfig({
      SENIORS_CONNECTOR_MODE: "http",
      SENIORS_API_BASE_URL: "https://seniors.example.com/",
      SENIORS_API_TOKEN: "x",
      SENIORS_CONNECTOR_TIMEOUT_MS: "999999",
      SENIORS_CONNECTOR_CACHE_TTL_MS: "-5",
    });
    expect(c.mode).toBe("http");
    expect(c.timeoutMs).toBe(30000);
    expect(c.cacheTtlMs).toBe(60000);
  });
});

describe("demo adapter", () => {
  it("returns clearly synthetic, labelled data with all sections", async () => {
    const snap = await new DemoSeniorsAdapter().fetchSnapshot();
    expect(snap.source).toBe("demo");
    expect(snap.schools.every((s) => s.name.includes("synthetic"))).toBe(true);
    expect(snap.usersByRole.map((u) => u.role)).toEqual(["student", "teacher", "parent", "school_admin"]);
    expect(snap.admissions.length).toBeGreaterThan(0);
    expect(snap.pilotRequests.length).toBeGreaterThan(0);
    expect(snap.activity.length).toBeGreaterThan(0);
  });
});

describe("http adapter — fail closed", () => {
  it("rejects missing endpoint/token at construction", () => {
    expect(() => new HttpSeniorsAdapter(cfg({ token: null }))).toThrowError(
      expect.objectContaining({ code: "not_configured" }),
    );
    expect(() => new HttpSeniorsAdapter(cfg({ baseUrl: null }))).toThrowError(
      expect.objectContaining({ code: "not_configured" }),
    );
  });
  it("rejects plain-http non-localhost endpoints, allows localhost", () => {
    expect(() => new HttpSeniorsAdapter(cfg({ baseUrl: "http://seniors.example.com" }))).toThrowError(
      expect.objectContaining({ code: "insecure_endpoint" }),
    );
    expect(() => new HttpSeniorsAdapter(cfg({ baseUrl: "http://localhost:3100" }))).not.toThrow();
  });
  it("GETs the snapshot endpoint with bearer token and forces source=live", async () => {
    const fetchFn = vi.fn(async () => jsonRes(livePayload));
    const snap = await new HttpSeniorsAdapter(cfg({}), fetchFn as never).fetchSnapshot();
    expect(snap.source).toBe("live");
    expect(snap.totals.students).toBe(10);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://seniors.example.com/api/hq/seniors/snapshot");
    expect(init.method).toBe("GET"); // read-only: never POST/PUT/DELETE
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-token");
  });
  it("maps 401/403, 500, malformed JSON and bad shape to typed errors, no data", async () => {
    const mk = (fn: () => Promise<Response>) => new HttpSeniorsAdapter(cfg({}), fn as never);
    await expect(mk(async () => jsonRes({}, 401)).fetchSnapshot()).rejects.toMatchObject({ code: "unauthorized" });
    await expect(mk(async () => jsonRes({}, 500)).fetchSnapshot()).rejects.toMatchObject({ code: "http_error" });
    await expect(mk(async () => new Response("not json")).fetchSnapshot()).rejects.toMatchObject({ code: "invalid_payload" });
    await expect(mk(async () => jsonRes({ totals: {} })).fetchSnapshot()).rejects.toMatchObject({ code: "invalid_payload" });
  });
  it("maps abort/timeout and network failures", async () => {
    const abort = new HttpSeniorsAdapter(cfg({}), (async () => {
      const e = new Error("aborted"); e.name = "TimeoutError"; throw e;
    }) as never);
    await expect(abort.fetchSnapshot()).rejects.toMatchObject({ code: "timeout" });
    const net = new HttpSeniorsAdapter(cfg({}), (async () => { throw new Error("ECONNREFUSED"); }) as never);
    await expect(net.fetchSnapshot()).rejects.toMatchObject({ code: "network" });
  });
});

describe("payload validation", () => {
  it("accepts a well-formed payload", () => {
    expect(validateSnapshot(livePayload).schools[0].name).toBe("Real School");
  });
  it("rejects negative counts, unknown roles/statuses and missing sections", () => {
    const neg = structuredClone(livePayload); neg.totals.students = -1;
    expect(() => validateSnapshot(neg)).toThrowError(SeniorsConnectorError);
    const role = structuredClone(livePayload); role.usersByRole[0].role = "superuser";
    expect(() => validateSnapshot(role)).toThrowError(SeniorsConnectorError);
    const missing = { ...livePayload } as Record<string, unknown>; delete missing.schools;
    expect(() => validateSnapshot(missing)).toThrowError(SeniorsConnectorError);
    expect(() => validateSnapshot(null)).toThrowError(SeniorsConnectorError);
  });
});
