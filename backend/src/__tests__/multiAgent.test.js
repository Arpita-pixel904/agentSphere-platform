import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../app.js";
import { resetRateLimitBuckets } from "../middleware/rateLimiter.js";

describe("Assessment 15: Multi-Agent Collaboration, Supervisor Routing & Loop Prevention", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("delegates a task across specialist agents within bounded hop budget", async () => {
    const res = await request(app)
      .post("/api/v1/orchestrate/delegate")
      .set("x-tenant-id", "tenant-acme-01")
      .set("x-user-role", "operator")
      .send({
        objective: "Check refund SOP compliance for high-value dispute",
        maxHops: 3,
      });

    expect(res.status).toBe(201);
    expect(res.body.delegation.status).toBe("Completed");
    expect(res.body.delegation.hopsExecuted).toBe(3);
    expect(res.body.delegation.handoffs).toHaveLength(3);
  });

  it("rejects excessive delegation hop counts to prevent infinite agent loops", async () => {
    const res = await request(app)
      .post("/api/v1/orchestrate/delegate")
      .set("x-tenant-id", "tenant-acme-01")
      .set("x-user-role", "operator")
      .send({
        objective: "Run recursive agent delegation",
        maxHops: 6,
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("INVALID_HOP_BUDGET");
  });
});