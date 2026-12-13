import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../app.js";
import { resetRateLimitBuckets } from "../middleware/rateLimiter.js";

describe("Assessment 12: Tenant API Keys & HMAC-Signed Webhooks", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("issues scoped tenant API keys and allows revoking them", async () => {
    const createRes = await request(app)
      .post("/api/v1/integrations/api-keys")
      .set("x-tenant-id", "tenant-acme-01")
      .set("x-user-role", "admin")
      .send({
        label: "Billing Automation Worker",
        scopes: ["executions:run", "knowledge:read"],
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.plaintextKey).toMatch(/^agsp_live_/);
    expect(createRes.body.apiKey.status).toBe("active");

    const keyId = createRes.body.apiKey.id;

    // Cross-tenant revocation must fail with 404
    const crossRevoke = await request(app)
      .post(`/api/v1/integrations/api-keys/${keyId}/revoke`)
      .set("x-tenant-id", "tenant-nova-02")
      .set("x-user-role", "admin");
    expect(crossRevoke.status).toBe(404);

    // Same-tenant revocation succeeds
    const revokeRes = await request(app)
      .post(`/api/v1/integrations/api-keys/${keyId}/revoke`)
      .set("x-tenant-id", "tenant-acme-01")
      .set("x-user-role", "admin");

    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.apiKey.status).toBe("revoked");
  });

  it("registers HTTPS webhooks and dispatches HMAC-SHA256 signed test events", async () => {
    const regRes = await request(app)
      .post("/api/v1/integrations/webhooks")
      .set("x-tenant-id", "tenant-nova-02")
      .set("x-user-role", "admin")
      .send({
        targetUrl: "https://hooks.novahealth.example/agentsphere",
        events: ["execution.completed", "policy.blocked"],
      });

    expect(regRes.status).toBe(201);
    const webhookId = regRes.body.webhook.id;

    const testRes = await request(app)
      .post(`/api/v1/integrations/webhooks/${webhookId}/test`)
      .set("x-tenant-id", "tenant-nova-02")
      .set("x-user-role", "operator")
      .send({ eventType: "execution.completed" });

    expect(testRes.status).toBe(200);
    expect(testRes.body.signature).toMatch(/^sha256=/);
    expect(testRes.body.payload.tenantId).toBe("tenant-nova-02");
  });
});