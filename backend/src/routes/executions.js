import { Router } from "express";
import { store } from "../store/memoryStore.js";
import { requireTenantContext, requireWriteRole } from "../middleware/tenantAuth.js";
import { runExecutionSchema } from "../validators/schemas.js";
import { executeAgentRun } from "../services/agentRuntime.js";

const router = Router();

router.use(requireTenantContext);

router.get("/", (req, res) => {
  const executions = store.executions.filter((e) => e.tenantId === req.tenant.id);
  res.json({ executions });
});

router.post("/run", requireWriteRole, (req, res, next) => {
  try {
    const parsed = runExecutionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.issues,
      });
    }

    const agent = store.agents.find(
      (a) => a.id === parsed.data.agentId && a.tenantId === req.tenant.id
    );

    if (!agent) {
      return res.status(404).json({
        error: "AGENT_NOT_FOUND",
        message: "Agent not found in active tenant workspace.",
      });
    }

    const trace = executeAgentRun({
      tenant: req.tenant,
      agent,
      inputPrompt: parsed.data.inputPrompt,
      requestedTool: parsed.data.requestedTool,
    });

    res.status(201).json({ execution: trace });
  } catch (err) {
    next(err);
  }
});

router.post("/:executionId/approve", requireWriteRole, (req, res) => {
  const execution = store.executions.find(
    (e) => e.id === req.params.executionId && e.tenantId === req.tenant.id
  );

  if (!execution) {
    return res.status(404).json({
      error: "EXECUTION_NOT_FOUND",
      message: "Execution trace not found in active tenant.",
    });
  }

  if (execution.status !== "Awaiting Approval") {
    return res.status(409).json({
      error: "INVALID_EXECUTION_STATE",
      message: `Cannot approve execution in '${execution.status}' state.`,
    });
  }

  execution.status = "Completed";
  execution.output = "Operator approved action; external webhook executed successfully.";
  execution.steps.push({
    stepName: `${execution.steps.length + 1}. Operator Approval & Commit`,
    detail: `Approved by role '${req.userRole}'`,
    durationMs: 280,
    status: "ok",
  });

  res.json({ execution });
});

export default router;