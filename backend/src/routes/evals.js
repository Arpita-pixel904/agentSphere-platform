import { Router } from "express";
import { runAIEvaluationBenchmark } from "../services/evalSuite.js";
import { retrieveTenantCitations } from "../services/ragEngine.js";
import { requireTenantContext } from "../middleware/tenantAuth.js";

const router = Router();

// Run automated AI evaluation suite
router.get("/benchmark", (_req, res) => {
  const report = runAIEvaluationBenchmark();
  res.json(report);
});

// Test grounded RAG citation retrieval for active tenant
router.post("/retrieve", requireTenantContext, (req, res) => {
  const query = String(req.body?.query || "").trim();
  if (query.length < 3) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      message: "Query must be at least 3 characters long.",
    });
  }

  const citations = retrieveTenantCitations({
    tenantId: req.tenant.id,
    query,
    topK: Number(req.body?.topK) || 3,
  });

  res.json({
    tenantId: req.tenant.id,
    query,
    citations,
  });
});

export default router;