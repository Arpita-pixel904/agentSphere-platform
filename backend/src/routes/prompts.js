import { Router } from "express";
import { z } from "zod";
import { store } from "../store/memoryStore.js";
import { requireTenantContext, requireWriteRole } from "../middleware/tenantAuth.js";
import {
  diffPromptVersions,
  listPromptVersions,
  recordPromptRevision,
  rollbackAgentPrompt,
} from "../services/promptGovernance.js";

const router = Router();
router.use(requireTenantContext);

const publishRevisionSchema = z.object({
  systemPrompt: z.string().min(15).max(4000),
  model: z.enum(["gpt-4o", "claude-3-7-sonnet", "gemini-2.0-flash"]).optional(),
  temperature: z.number().min(0).max(1).optional(),
  changeReason: z.string().min(3).max(200).default("Prompt update via governance API"),
});

const rollbackSchema = z.object({
  targetVersion: z.string().min(3).max(32),
});

// List immutable prompt version history for an agent
router.get("/:agentId/versions", (req, res) => {
  const agent = store.agents.find(
    (a) => a.id === req.params.agentId && a.tenantId === req.tenant.id
  );
  if (!agent) {
    return res.status(404).json({
      error: "AGENT_NOT_FOUND",
      message: "Agent not found within active tenant workspace.",
    });
  }

  const versions = listPromptVersions({
    tenantId: req.tenant.id,
    agentId: agent.id,
  });

  res.json({
    agentId: agent.id,
    activeVersion: agent.promptVersion,
    versions,
  });
});

// Publish a new audited prompt version
router.post("/:agentId/versions", requireWriteRole, (req, res) => {
  const agent = store.agents.find(
    (a) => a.id === req.params.agentId && a.tenantId === req.tenant.id
  );
  if (!agent) {
    return res.status(404).json({
      error: "AGENT_NOT_FOUND",
      message: "Agent not found within active tenant workspace.",
    });
  }

  const parsed = publishRevisionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: parsed.error.issues,
    });
  }

  const revision = recordPromptRevision({
    tenantId: req.tenant.id,
    agent,
    newSystemPrompt: parsed.data.systemPrompt,
    newModel: parsed.data.model,
    newTemperature: parsed.data.temperature,
    authorRole: req.userRole,
    changeReason: parsed.data.changeReason,
  });

  res.status(201).json({
    agent,
    revision,
  });
});

// Compare two prompt versions
router.get("/:agentId/diff", (req, res, next) => {
  try {
    const { from, to } = req.query;
    if (!from || !to) {
      return res.status(400).json({
        error: "MISSING_DIFF_PARAMS",
        message: "Query parameters 'from' and 'to' are required (e.g. ?from=v1.4.2&to=v1.4.3).",
      });
    }

    const diff = diffPromptVersions({
      tenantId: req.tenant.id,
      agentId: req.params.agentId,
      fromVersion: String(from),
      toVersion: String(to),
    });

    res.json({ diff });
  } catch (err) {
    next(err);
  }
});

// Rollback active agent prompt to a previous version (creates forward audit entry)
router.post("/:agentId/rollback", requireWriteRole, (req, res, next) => {
  try {
    const agent = store.agents.find(
      (a) => a.id === req.params.agentId && a.tenantId === req.tenant.id
    );
    if (!agent) {
      return res.status(404).json({
        error: "AGENT_NOT_FOUND",
        message: "Agent not found within active tenant workspace.",
      });
    }

    const parsed = rollbackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.issues,
      });
    }

    const revision = rollbackAgentPrompt({
      tenantId: req.tenant.id,
      agent,
      targetVersion: parsed.data.targetVersion,
      authorRole: req.userRole,
    });

    res.json({
      message: `Rolled back ${agent.name} to ${parsed.data.targetVersion} as ${revision.version}`,
      agent,
      revision,
    });
  } catch (err) {
    next(err);
  }
});

export default router;