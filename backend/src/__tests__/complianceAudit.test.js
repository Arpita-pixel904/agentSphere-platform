import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../app.js";
import { resetRateLimitBuckets } from "../middleware/rateLimiter.js";

describe("Assessment 14: Compliance Governance & SHA-256 Hash-Chained Audit Ledger", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("updates compliance policy, appends hash-chained audit events, and verifies integrity", async () => {
    const tenantId = "tenant-acme-01";

    const policyRes = await request(app)
      .patch("/api/v1/compliance/policy")
      .set("x-tenant-id", tenantId)
      .set("x-user-role", "admin")
      .send({
        auditRetentionDays: 730,
        piiRedactionEnforced: true,
      });

    expect(policyRes.status).toBe(200);
    expect(policyRes.body.policy.auditRetentionDays).toBe(730);

    const logRes = await request(app)
      .post("/api/v1/compliance/audit")
      .set("x-tenant-id", tenantId)
      .set("x-user-role", "operator")
      .send({
        action: "HIGH_RISK_REFUND_REVIEWED",
        resource: "executions/exec-9081",
        outcome: "ALLOWED",
      });

    expect(logRes.status).toBe(201);
    expect(logRes.body.entry.entryHash).toHaveLength(64);

    const auditRes = await request(app)
      .get("/api/v1/compliance/audit")
      .set("x-tenant-id", tenantId);

    expect(auditRes.status).toBe(200);
    expect(auditRes.body.chainIntegrity.valid).toBe(true);
    expect(auditRes.body.chainIntegrity.checkedEntries).toBeGreaterThanOrEqual(3);
  });

  it("exports tenant-isolated audit trail as CSV", async () => {
    const csvRes = await request(app)
      .get("/api/v1/compliance/audit/export.csv")
      .set("x-tenant-id", "tenant-nova-02");

    expect(csvRes.status).toBe(200);
    expect(csvRes.headers["content-type"]).toContain("text/csv");
    expect(csvRes.text).toContain("id,tenantId,timestamp,actorRole,action,resource,outcome,entryHash");
    expect(csvRes.text).toContain("tenant-nova-02");
    expect(csvRes.text).not.toContain("tenant-acme-01");
  });
});