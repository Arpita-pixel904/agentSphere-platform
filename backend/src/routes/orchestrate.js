import { Router } from "express";
import { z } from "zod";
import { requireTenantContext, requireWriteRole } from "../middleware/tenantAuth.js";
import {
  getMultiAgentRoster,
  runMultiAgentCollaboration,
} from "../services/multiAgentOrchestrator.js";

const router = Router();
router.use(requireTenantContext);

const orchestrateSchema = z.object({
  objective: z.string().min(5).max(2000),
  maxHops: z.number().int().min(1).max(6).default(3),
});

router.get("/roster", (req, res) => {
  res.json({ roster: getMultiAgentRoster(req.tenant.id) });
});

router.post("/delegate", requireWriteRole, (req, res, next) => {
  try {
    const parsed = orchestrateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.issues,
      });
    }

    const result = runMultiAgentCollaboration({
      tenant: req.tenant,
      objective: parsed.data.objective,
      maxHops: parsed.data.maxHops,
    });

    res.status(201).json({ delegation: result });
  } catch (err) {
    next(err);
  }
});

export default router;