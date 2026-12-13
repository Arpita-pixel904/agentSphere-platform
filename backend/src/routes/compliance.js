import { Router } from "express";
import { z } from "zod";
import { requireTenantContext, requireWriteRole } from "../middleware/tenantAuth.js";
import {
  appendComplianceEvent,
  exportTenantAuditCsv,
  getTenantCompliancePolicy,
  listTenantAuditLedger,
  updateTenantCompliancePolicy,
  verifyTenantAuditChain,
} from "../services/complianceAudit.js";

const router = Router();
router.use(requireTenantContext);

const policyUpdateSchema = z.object({
  dataResidencyRegion: z.string().min(3).max(80).optional(),
  frameworks: z.array(z.string().min(2).max(40)).min(1).max(8).optional(),
  piiRedactionEnforced: z.boolean().optional(),
  humanApprovalMandatoryForHighRisk: z.boolean().optional(),
  auditRetentionDays: z.number().int().min(30).max(3650).optional(),
});

const logEventSchema = z.object({
  action: z.string().min(3).max(80),
  resource: z.string().min(2).max(160),
  outcome: z.enum(["ALLOWED", "BLOCKED", "ESCALATED"]).default("ALLOWED"),
});

router.get("/policy", (req, res) => {
  res.json({ policy: getTenantCompliancePolicy(req.tenant.id) });
});

router.patch("/policy", requireWriteRole, (req, res) => {
  const parsed = policyUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: parsed.error.issues,
    });
  }

  const policy = updateTenantCompliancePolicy({
    tenantId: req.tenant.id,
    actorRole: req.userRole,
    updates: parsed.data,
  });

  res.json({ policy });
});

router.get("/audit", (req, res) => {
  const entries = listTenantAuditLedger(req.tenant.id);
  const chainIntegrity = verifyTenantAuditChain(req.tenant.id);
  res.json({
    tenantId: req.tenant.id,
    chainIntegrity,
    entries,
  });
});

router.post("/audit", requireWriteRole, (req, res) => {
  const parsed = logEventSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: parsed.error.issues,
    });
  }

  const entry = appendComplianceEvent({
    tenantId: req.tenant.id,
    actorRole: req.userRole,
    action: parsed.data.action,
    resource: parsed.data.resource,
    outcome: parsed.data.outcome,
  });

  res.status(201).json({ entry });
});

router.get("/audit/export.csv", (req, res) => {
  const csv = exportTenantAuditCsv(req.tenant.id);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="agentsphere-audit-${req.tenant.id}.csv"`
  );
  res.send(csv);
});

export default router;