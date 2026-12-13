import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import app from "../app.js";
import { resetRateLimitBuckets } from "../middleware/rateLimiter.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../../../");

describe("Assessment 10: Git & Prompt Version Governance", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("publishes immutable prompt versions, computes diffs, and supports safe rollback", async () => {
    const tenantId = "tenant-acme-01";
    const agentId = "agent-01";

    // 1. Fetch baseline version history
    const listRes = await request(app)
      .get(`/api/v1/prompts/${agentId}/versions`)
      .set("x-tenant-id", tenantId);

    expect(listRes.status).toBe(200);
    const baselineVersion = listRes.body.activeVersion;

    // 2. Publish a new prompt revision
    const publishRes = await request(app)
      .post(`/api/v1/prompts/${agentId}/versions`)
      .set("x-tenant-id", tenantId)
      .set("x-user-role", "admin")
      .send({
        systemPrompt:
          "You are the Acme FinOps Compliance Assistant v2. Require dual sign-off for refunds above INR 5,000.",
        changeReason: "Tightened high-value refund compliance threshold",
      });

    expect(publishRes.status).toBe(201);
    const newVersion = publishRes.body.revision.version;
    expect(newVersion).not.toBe(baselineVersion);
    expect(publishRes.body.revision.contentHash).toHaveLength(16);

    // 3. Diff baseline vs new version
    const diffRes = await request(app)
      .get(`/api/v1/prompts/${agentId}/diff`)
      .query({ from: baselineVersion, to: newVersion })
      .set("x-tenant-id", tenantId);

    expect(diffRes.status).toBe(200);
    expect(diffRes.body.diff.promptChanged).toBe(true);

    // 4. Rollback to baseline version
    const rollbackRes = await request(app)
      .post(`/api/v1/prompts/${agentId}/rollback`)
      .set("x-tenant-id", tenantId)
      .set("x-user-role", "admin")
      .send({ targetVersion: baselineVersion });

    expect(rollbackRes.status).toBe(200);
    expect(rollbackRes.body.revision.changeReason).toContain(
      `Rollback to verified release ${baselineVersion}`
    );
  });

  it("blocks viewer role and cross-tenant actors from rolling back prompts", async () => {
    const viewerAttempt = await request(app)
      .post("/api/v1/prompts/agent-01/rollback")
      .set("x-tenant-id", "tenant-acme-01")
      .set("x-user-role", "viewer")
      .send({ targetVersion: "v1.4.2" });

    expect(viewerAttempt.status).toBe(403);

    const crossTenantAttempt = await request(app)
      .post("/api/v1/prompts/agent-02/rollback")
      .set("x-tenant-id", "tenant-acme-01")
      .set("x-user-role", "admin")
      .send({ targetVersion: "v2.0.1" });

    expect(crossTenantAttempt.status).toBe(404);
  });

  it("passes repository secret-leak and .env governance check script", () => {
    const output = execFileSync("node", ["scripts/pre-commit-check.js"], {
      cwd: rootDir,
      encoding: "utf8",
    });
    expect(output).toContain("Git Governance Check PASSED");
  });
});