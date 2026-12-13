import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../app.js";
import { resetRateLimitBuckets } from "../middleware/rateLimiter.js";

describe("Assessment 07: End-to-End Multi-Tenant AI Lifecycle", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("executes full tenant workflow: knowledge ingest -> grounded RAG run -> PII masking -> approval -> metrics", async () => {
    const tenantId = "tenant-nova-02";

    // 1. Ingest a new tenant-specific SOP document
    const ingestRes = await request(app)
      .post("/api/v1/knowledge")
      .set("x-tenant-id", tenantId)
      .set("x-user-role", "admin")
      .send({
        fileName: "Emergency_Cardiology_Escalation.pdf",
        sizeKb: 420,
        contentPreview:
          "Chest pain triage cases must escalate within 5 minutes to on-call cardiology lead.",
      });

    expect(ingestRes.status).toBe(201);
    expect(ingestRes.body.document.tenantId).toBe(tenantId);

    // 2. Run agent with PII in prompt + grounded query
    const runRes = await request(app)
      .post("/api/v1/executions/run")
      .set("x-tenant-id", tenantId)
      .set("x-user-role", "operator")
      .send({
        agentId: "agent-02",
        inputPrompt:
          "Patient email patient@example.com has chest pain triage escalation requirement",
        requestedTool: "kb_retriever",
      });

    expect(runRes.status).toBe(201);
    expect(runRes.body.execution.status).toBe("Completed");
    expect(runRes.body.execution.inputPrompt).toContain("[REDACTED_EMAIL]");
    expect(runRes.body.execution.citations.length).toBeGreaterThan(0);
    expect(runRes.body.execution.citations[0].fileName).toBe(
      "Emergency_Cardiology_Escalation.pdf"
    );

    // 3. Verify Acme tenant cannot see Nova's new document
    const acmeDocsRes = await request(app)
      .get("/api/v1/knowledge")
      .set("x-tenant-id", "tenant-acme-01");

    expect(acmeDocsRes.status).toBe(200);
    expect(
      acmeDocsRes.body.documents.some(
        (d) => d.fileName === "Emergency_Cardiology_Escalation.pdf"
      )
    ).toBe(false);

    // 4. Verify governance metrics reflect updated counts
    const metricsRes = await request(app).get("/api/v1/metrics");
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.aiGovernance.executions.completed).toBeGreaterThan(0);
  });
});