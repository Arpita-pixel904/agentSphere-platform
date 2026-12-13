import { Router } from "express";
import { store } from "../store/memoryStore.js";
import { telemetryMetrics } from "../middleware/observability.js";

const router = Router();

router.get("/", (_req, res) => {
  const blockedCount = store.executions.filter((e) => e.status === "Blocked (Policy)").length;
  const awaitingApprovalCount = store.executions.filter(
    (e) => e.status === "Awaiting Approval"
  ).length;
  const completedCount = store.executions.filter((e) => e.status === "Completed").length;

  const totalTokensUsed = store.tenants.reduce((sum, t) => sum + t.usedTokens, 0);
  const totalTokenQuota = store.tenants.reduce((sum, t) => sum + t.monthlyTokenQuota, 0);

  res.json({
    service: "agentsphere-backend",
    uptimeSec: Math.round(process.uptime()),
    http: {
      totalRequests: telemetryMetrics.totalRequests,
      errorResponses: telemetryMetrics.errorResponses,
      avgLatencyMs: telemetryMetrics.avgLatencyMs,
    },
    aiGovernance: {
      totalTenants: store.tenants.length,
      totalAgents: store.agents.length,
      totalKnowledgeDocs: store.knowledgeDocs.length,
      executions: {
        completed: completedCount,
        awaitingApproval: awaitingApprovalCount,
        blockedByPolicy: blockedCount,
      },
      tokens: {
        used: totalTokensUsed,
        quota: totalTokenQuota,
        utilizationPct: Number(((totalTokensUsed / totalTokenQuota) * 100).toFixed(2)),
      },
    },
    timestamp: new Date().toISOString(),
  });
});

export default router;