import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../app.js";
import { resetRateLimitBuckets } from "../middleware/rateLimiter.js";

describe("Assessment 13: Multi-Region Failover, Snapshots & DR Drills", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("creates a tenant snapshot, mutates agent config, and restores state cleanly", async () => {
    const tenantId = "tenant-acme-01";
    const agentId = "agent-01";

    // 1. Capture snapshot
    const snapRes = await request(app)
      .post("/api/v1/dr/snapshots")
      .set("x-tenant-id", tenantId)
      .set("x-user-role", "admin")
      .send({ label: "Pre-change baseline" });

    expect(snapRes.status).toBe(201);
    const snapshotId = snapRes.body.snapshot.id;
    expect(snapRes.body.snapshot.checksum).toHaveLength(16);

    // 2. Mutate agent temperature
    await request(app)
      .patch(`/api/v1/agents/${agentId}`)
      .set("x-tenant-id", tenantId)
      .set("x-user-role", "admin")
      .send({ temperature: 0.9 });

    // 3. Restore snapshot
    const restoreRes = await request(app)
      .post("/api/v1/dr/snapshots/restore")
      .set("x-tenant-id", tenantId)
      .set("x-user-role", "admin")
      .send({ snapshotId });

    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.restore.restoredSnapshotId).toBe(snapshotId);

    // 4. Verify restored temperature is back to 0.2
    const agentsRes = await request(app)
      .get("/api/v1/agents")
      .set("x-tenant-id", tenantId);
    const restoredAgent = agentsRes.body.agents.find((a) => a.id === agentId);
    expect(restoredAgent.temperature).toBe(0.2);
  });

  it("triggers regional failover and executes automated backup/restore drill", async () => {
    const failoverRes = await request(app)
      .post("/api/v1/dr/failover")
      .set("x-tenant-id", "tenant-acme-01")
      .set("x-user-role", "admin")
      .send({ targetRegion: "ap-southeast-1", reason: "Mumbai AZ drill" });

    expect(failoverRes.status).toBe(200);
    expect(failoverRes.body.failover.activeRegion).toBe("ap-southeast-1");
    expect(failoverRes.body.failover.rtoCompliant).toBe(true);

    const drillRes = await request(app)
      .post("/api/v1/dr/drills/run")
      .set("x-tenant-id", "tenant-acme-01")
      .set("x-user-role", "admin")
      .send({ drillType: "backup_and_restore" });

    expect(drillRes.status).toBe(201);
    expect(drillRes.body.drill.passed).toBe(true);
    expect(drillRes.body.drill.restoreVerified).toBe(true);
  });
});