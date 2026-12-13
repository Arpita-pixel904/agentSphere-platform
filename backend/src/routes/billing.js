import { Router } from "express";
import { z } from "zod";
import { requireTenantContext, requireWriteRole } from "../middleware/tenantAuth.js";
import {
  PLAN_CATALOG,
  generateTenantBillingSummary,
  upgradeTenantPlan,
} from "../services/billingService.js";

const router = Router();
router.use(requireTenantContext);

const upgradeSchema = z.object({
  targetPlan: z.enum(["Starter", "Growth", "Enterprise"]),
});

// View available subscription plans
router.get("/plans", (_req, res) => {
  res.json({ plans: Object.values(PLAN_CATALOG) });
});

// Get active tenant metered usage & invoice summary
router.get("/summary", (req, res) => {
  const summary = generateTenantBillingSummary(req.tenant);
  res.json({ billing: summary });
});

// Upgrade or switch tenant subscription tier
router.post("/upgrade", requireWriteRole, (req, res, next) => {
  try {
    const parsed = upgradeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.issues,
      });
    }

    const updatedSummary = upgradeTenantPlan({
      tenant: req.tenant,
      targetPlan: parsed.data.targetPlan,
    });

    res.json({
      message: `Workspace upgraded to ${parsed.data.targetPlan} plan.`,
      billing: updatedSummary,
    });
  } catch (err) {
    next(err);
  }
});

export default router;