import { Router } from "express";
import { z } from "zod";
import { requireTenantContext, requireWriteRole } from "../middleware/tenantAuth.js";
import {
  createTenantApiKey,
  listTenantApiKeys,
  listTenantWebhooks,
  registerTenantWebhook,
  revokeTenantApiKey,
  triggerTestWebhookDelivery,
} from "../services/webhookAndKeys.js";

const router = Router();
router.use(requireTenantContext);

const createKeySchema = z.object({
  label: z.string().min(3).max(80),
  scopes: z
    .array(z.enum(["executions:run", "knowledge:read", "knowledge:write", "agents:read"]))
    .min(1),
});

const createWebhookSchema = z.object({
  targetUrl: z.string().url().startsWith("https://", "Webhook URL must use HTTPS"),
  events: z
    .array(
      z.enum([
        "execution.completed",
        "execution.awaiting_approval",
        "policy.blocked",
        "knowledge.indexed",
      ])
    )
    .min(1),
});

// API Keys
router.get("/api-keys", (req, res) => {
  res.json({ apiKeys: listTenantApiKeys(req.tenant.id) });
});

router.post("/api-keys", requireWriteRole, (req, res) => {
  const parsed = createKeySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: parsed.error.issues,
    });
  }

  const created = createTenantApiKey({
    tenantId: req.tenant.id,
    label: parsed.data.label,
    scopes: parsed.data.scopes,
  });

  res.status(201).json({
    apiKey: created.record,
    plaintextKey: created.plaintextKey,
  });
});

router.post("/api-keys/:keyId/revoke", requireWriteRole, (req, res, next) => {
  try {
    const revoked = revokeTenantApiKey({
      tenantId: req.tenant.id,
      keyId: req.params.keyId,
    });
    res.json({ apiKey: revoked });
  } catch (err) {
    next(err);
  }
});

// Webhooks
router.get("/webhooks", (req, res) => {
  res.json({ webhooks: listTenantWebhooks(req.tenant.id) });
});

router.post("/webhooks", requireWriteRole, (req, res) => {
  const parsed = createWebhookSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: parsed.error.issues,
    });
  }

  const webhook = registerTenantWebhook({
    tenantId: req.tenant.id,
    targetUrl: parsed.data.targetUrl,
    events: parsed.data.events,
  });

  res.status(201).json({ webhook });
});

router.post("/webhooks/:webhookId/test", requireWriteRole, (req, res, next) => {
  try {
    const result = triggerTestWebhookDelivery({
      tenantId: req.tenant.id,
      webhookId: req.params.webhookId,
      eventType: req.body?.eventType,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;