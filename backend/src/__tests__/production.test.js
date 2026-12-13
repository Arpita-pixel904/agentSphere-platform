import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../app.js";
import { resetRateLimitBuckets } from "../middleware/rateLimiter.js";

describe("Assessment 05: Production Readiness, Observability & Rate Limiting", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("attaches X-Request-Id and rate limit headers on API responses", async () => {
    const res = await request(app)
      .get("/api/v1/health")
      .set("x-tenant-id", "tenant-acme-01");

    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toMatch(/^req-/);
    expect(res.headers["x-ratelimit-limit"]).toBeDefined();
    expect(res.headers["x-ratelimit-remaining"]).toBeDefined();
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("exposes structured AI governance & HTTP metrics at /api/v1/metrics", async () => {
    const res = await request(app).get("/api/v1/metrics");

    expect(res.status).toBe(200);
    expect(res.body.service).toBe("agentsphere-backend");
    expect(res.body.aiGovernance).toHaveProperty("totalTenants");
    expect(res.body.aiGovernance).toHaveProperty("executions");
    expect(res.body.aiGovernance).toHaveProperty("tokens");
  });

  it("returns structured JSON 404 with requestId for unknown endpoints", async () => {
    const res = await request(app).get("/api/v1/non-existent-route");

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("ROUTE_NOT_FOUND");
    expect(res.body.requestId).toMatch(/^req-/);
  });

  it("enforces per-tenant rate limiting when burst threshold is exceeded", async () => {
    const limit = Number(process.env.DEFAULT_RATE_LIMIT_PER_MIN) || 60;

    for (let i = 0; i < limit; i++) {
      const okRes = await request(app)
        .get("/api/v1/health")
        .set("x-tenant-id", "tenant-burst-test");
      expect(okRes.status).toBe(200);
    }

    const blockedRes = await request(app)
      .get("/api/v1/health")
      .set("x-tenant-id", "tenant-burst-test");

    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body.error).toBe("RATE_LIMIT_EXCEEDED");

    // Other tenants remain unaffected
    const otherTenantRes = await request(app)
      .get("/api/v1/health")
      .set("x-tenant-id", "tenant-acme-01");
    expect(otherTenantRes.status).toBe(200);
  });
});