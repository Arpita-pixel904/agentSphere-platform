import crypto from "node:crypto";
import { store } from "../store/memoryStore.js";

function ensureIntegrationStore() {
  if (!store.apiKeys) {
    store.apiKeys = [
      {
        id: "key-acme-default",
        tenantId: "tenant-acme-01",
        label: "Production ERP Integration Key",
        prefix: "agsp_live_9f4a",
        keyHash: crypto.createHash("sha256").update("agsp_live_9f4a_acme_seed").digest("hex"),
        scopes: ["executions:run", "knowledge:read"],
        status: "active",
        createdAt: "2026-12-10T10:00:00.000Z",
      },
    ];
  }
  if (!store.webhooks) {
    store.webhooks = [
      {
        id: "wh-acme-01",
        tenantId: "tenant-acme-01",
        targetUrl: "https://hooks.acmefintech.example/agentsphere/events",
        events: ["execution.awaiting_approval", "policy.blocked"],
        signingSecret: "whsec_acme_9918273645abcdef",
        active: true,
        deliveries: [],
        createdAt: "2026-12-11T14:30:00.000Z",
      },
    ];
  }
  return { apiKeys: store.apiKeys, webhooks: store.webhooks };
}

export function listTenantApiKeys(tenantId) {
  const { apiKeys } = ensureIntegrationStore();
  return apiKeys.filter((k) => k.tenantId === tenantId);
}

export function createTenantApiKey({ tenantId, label, scopes }) {
  const { apiKeys } = ensureIntegrationStore();
  const rawSecret = `agsp_live_${crypto.randomBytes(16).toString("hex")}`;
  const prefix = rawSecret.slice(0, 14);
  const keyHash = crypto.createHash("sha256").update(rawSecret).digest("hex");

  const record = {
    id: `key-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    tenantId,
    label,
    prefix,
    keyHash,
    scopes,
    status: "active",
    createdAt: new Date().toISOString(),
  };

  apiKeys.unshift(record);

  // Return plaintext key only once at creation time
  return {
    record,
    plaintextKey: rawSecret,
  };
}

export function revokeTenantApiKey({ tenantId, keyId }) {
  const { apiKeys } = ensureIntegrationStore();
  const key = apiKeys.find((k) => k.id === keyId && k.tenantId === tenantId);
  if (!key) {
    const err = new Error("API key not found in active tenant workspace.");
    err.statusCode = 404;
    err.code = "API_KEY_NOT_FOUND";
    throw err;
  }
  key.status = "revoked";
  key.revokedAt = new Date().toISOString();
  return key;
}

export function listTenantWebhooks(tenantId) {
  const { webhooks } = ensureIntegrationStore();
  return webhooks.filter((w) => w.tenantId === tenantId);
}

export function registerTenantWebhook({ tenantId, targetUrl, events }) {
  const { webhooks } = ensureIntegrationStore();
  const signingSecret = `whsec_${crypto.randomBytes(16).toString("hex")}`;

  const hook = {
    id: `wh-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    tenantId,
    targetUrl,
    events,
    signingSecret,
    active: true,
    deliveries: [],
    createdAt: new Date().toISOString(),
  };

  webhooks.unshift(hook);
  return hook;
}

export function signWebhookPayload(payloadObj, signingSecret) {
  const serialized = JSON.stringify(payloadObj);
  const signature = crypto
    .createHmac("sha256", signingSecret)
    .update(serialized)
    .digest("hex");
  return `sha256=${signature}`;
}

export function triggerTestWebhookDelivery({ tenantId, webhookId, eventType }) {
  const { webhooks } = ensureIntegrationStore();
  const hook = webhooks.find((w) => w.id === webhookId && w.tenantId === tenantId);
  if (!hook) {
    const err = new Error("Webhook subscription not found in active tenant.");
    err.statusCode = 404;
    err.code = "WEBHOOK_NOT_FOUND";
    throw err;
  }

  const eventPayload = {
    id: `evt-${Date.now()}`,
    tenantId,
    type: eventType || hook.events[0] || "execution.completed",
    timestamp: new Date().toISOString(),
    data: {
      agentId: "agent-01",
      status: "Awaiting Approval",
      message: "Test signed webhook event dispatched by AgentSphere",
    },
  };

  const signature = signWebhookPayload(eventPayload, hook.signingSecret);
  const deliveryRecord = {
    deliveryId: `del-${Date.now()}`,
    eventType: eventPayload.type,
    signatureHeader: signature,
    status: "delivered (simulated 200 OK)",
    deliveredAt: new Date().toISOString(),
  };

  hook.deliveries.unshift(deliveryRecord);
  return {
    webhookId: hook.id,
    targetUrl: hook.targetUrl,
    signature,
    payload: eventPayload,
    delivery: deliveryRecord,
  };
}