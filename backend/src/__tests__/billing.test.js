import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../app.js";
import { resetRateLimitBuckets } from "../middleware/rateLimiter.js";

describe("Assessment 11: Multi-Tenant Billing, Token Metering & Plan Upgrades", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("lists subscription plans and calculates tenant-isolated token usage charges", async () => {
    const plansRes = await request(app)
      .get("/api/v1/billing/plans")
      .set("x-tenant-id", "tenant-acme-01");

    expect(plansRes.status).toBe(200);
    expect(plansRes.body.plans).toHaveLength(3);

    const summaryRes = await request(app)
      .get("/api/v1/billing/summary")
      .set("x-tenant-id", "tenant-acme-01");

    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.billing.tenantId).toBe("tenant-acme-01");
    expect(summaryRes.body.billing.chargesInr.totalEstimated).toBeGreaterThan(0);
    expect(summaryRes.body.billing.quota.utilizationPct).toBeGreaterThan(0);
  });

  it("allows admin/owner to upgrade tenant plan and blocks read-only viewer role", async () => {
    const blockedRes = await request(app)
      .post("/api/v1/billing/upgrade")
      .set("x-tenant-id", "tenant-nova-02")
      .set("x-user-role", "viewer")
      .send({ targetPlan: "Enterprise" });

    expect(blockedRes.status).toBe(403);

    const upgradeRes = await request(app)
      .post("/api/v1/billing/upgrade")
      .set("x-tenant-id", "tenant-nova-02")
      .set("x-user-role", "owner")
      .send({ targetPlan: "Enterprise" });

    expect(upgradeRes.status).toBe(200);
    expect(upgradeRes.body.billing.plan).toBe("Enterprise");
    expect(upgradeRes.body.billing.quota.monthlyTokenQuota).toBe(5000000);
  });
});