import { Router } from "express";
import { store } from "../store/memoryStore.js";
import { requireTenantContext, requireWriteRole } from "../middleware/tenantAuth.js";
import { createWorkflowSchema } from "../validators/schemas.js";

const router = Router();

router.use(requireTenantContext);

router.get("/", (req, res) => {
  const workflows = store.workflows.filter((w) => w.tenantId === req.tenant.id);
  res.json({ workflows });
});

router.post("/", requireWriteRole, (req, res) => {
  const parsed = createWorkflowSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: parsed.error.issues,
    });
  }

  const agentExists = store.agents.some(
    (a) => a.id === parsed.data.agentId && a.tenantId === req.tenant.id
  );
  if (!agentExists) {
    return res.status(404).json({
      error: "AGENT_NOT_FOUND",
      message: "Target agent does not exist in active tenant.",
    });
  }

  const workflow = {
    id: `wf-${Date.now()}`,
    tenantId: req.tenant.id,
    agentId: parsed.data.agentId,
    name: parsed.data.name,
    steps: parsed.data.steps.map((s, idx) => ({
      ...s,
      id: `step-${Date.now()}-${idx + 1}`,
      order: idx + 1,
    })),
  };

  store.workflows.push(workflow);
  res.status(201).json({ workflow });
});

export default router;