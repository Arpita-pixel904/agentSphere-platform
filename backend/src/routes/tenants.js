import { Router } from "express";
import { store } from "../store/memoryStore.js";
import { requireTenantContext } from "../middleware/tenantAuth.js";

const router = Router();

// List available workspaces
router.get("/", (_req, res) => {
  res.json({ tenants: store.tenants });
});

// Get active tenant quota & summary
router.get("/current", requireTenantContext, (req, res) => {
  const { tenant } = req;
  const agentCount = store.agents.filter((a) => a.tenantId === tenant.id).length;
  const docCount = store.knowledgeDocs.filter((d) => d.tenantId === tenant.id).length;
  const executionCount = store.executions.filter((e) => e.tenantId === tenant.id).length;

  res.json({
    tenant,
    stats: {
      agentCount,
      docCount,
      executionCount,
      remainingTokens: Math.max(0, tenant.monthlyTokenQuota - tenant.usedTokens),
    },
  });
});

export default router;