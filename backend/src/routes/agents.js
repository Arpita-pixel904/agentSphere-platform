import { Router } from "express";
import { store } from "../store/memoryStore.js";
import { requireTenantContext, requireWriteRole } from "../middleware/tenantAuth.js";
import { createAgentSchema, updateAgentSchema } from "../validators/schemas.js";

const router = Router();

router.use(requireTenantContext);

router.get("/", (req, res) => {
  const agents = store.agents.filter((a) => a.tenantId === req.tenant.id);
  res.json({ agents });
});

router.post("/", requireWriteRole, (req, res) => {
  const parsed = createAgentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: parsed.error.issues,
    });
  }

  const newAgent = {
    id: `agent-${Date.now()}`,
    tenantId: req.tenant.id,
    ...parsed.data,
    promptVersion: "v1.0.0",
    updatedAt: new Date().toISOString(),
  };

  store.agents.push(newAgent);
  res.status(201).json({ agent: newAgent });
});

router.patch("/:agentId", requireWriteRole, (req, res) => {
  const agent = store.agents.find(
    (a) => a.id === req.params.agentId && a.tenantId === req.tenant.id
  );

  if (!agent) {
    return res.status(404).json({
      error: "AGENT_NOT_FOUND",
      message: "Agent not found within active tenant boundary.",
    });
  }

  const parsed = updateAgentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: parsed.error.issues,
    });
  }

  const parts = agent.promptVersion.replace(/^v/, "").split(".").map(Number);
  const nextVersion = `v${parts[0] || 1}.${parts[1] || 0}.${(parts[2] || 0) + 1}`;

  Object.assign(agent, parsed.data, {
    promptVersion: nextVersion,
    updatedAt: new Date().toISOString(),
  });

  res.json({ agent });
});

export default router;