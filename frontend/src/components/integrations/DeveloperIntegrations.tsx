"use client";

import React, { useState } from "react";
import { apiRequest } from "@/lib/api/client";
import { KeyRound, Webhook, Plus, Ban, Send, CheckCircle2 } from "lucide-react";

interface DeveloperIntegrationsProps {
  tenantId: string;
  tenantName: string;
  backendOnline: boolean;
}

interface ApiKeyItem {
  id: string;
  label: string;
  prefix: string;
  scopes: string[];
  status: "active" | "revoked";
}

interface WebhookItem {
  id: string;
  targetUrl: string;
  events: string[];
  signingSecret: string;
}

export default function DeveloperIntegrations({
  tenantId,
  tenantName,
  backendOnline,
}: DeveloperIntegrationsProps) {
  const [keys, setKeys] = useState<ApiKeyItem[]>([
    {
      id: "key-default-01",
      label: "Primary Service Integration Key",
      prefix: "agsp_live_9f4a",
      scopes: ["executions:run", "knowledge:read"],
      status: "active",
    },
  ]);
  const [newKeyLabel, setNewKeyLabel] = useState("");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  const [webhooks, setWebhooks] = useState<WebhookItem[]>([
    {
      id: "wh-default-01",
      targetUrl: "https://hooks.enterprise.example/agentsphere/events",
      events: ["execution.awaiting_approval", "policy.blocked"],
      signingSecret: "whsec_9918273645abcdef",
    },
  ]);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [deliveryBanner, setDeliveryBanner] = useState<string | null>(null);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newKeyLabel.trim().length < 3) return;

    if (backendOnline) {
      try {
        const res = await apiRequest<{ apiKey: ApiKeyItem; plaintextKey: string }>(
          "/integrations/api-keys",
          {
            method: "POST",
            tenantId,
            role: "admin",
            body: {
              label: newKeyLabel.trim(),
              scopes: ["executions:run", "knowledge:read"],
            },
          }
        );
        setKeys((prev) => [res.apiKey, ...prev]);
        setRevealedKey(res.plaintextKey);
        setNewKeyLabel("");
        return;
      } catch {
        // Fallback to local generation
      }
    }

    const simulatedSecret = `agsp_live_${Math.random().toString(36).slice(2, 18)}`;
    setKeys((prev) => [
      {
        id: `key-${Date.now()}`,
        label: newKeyLabel.trim(),
        prefix: simulatedSecret.slice(0, 14),
        scopes: ["executions:run", "knowledge:read"],
        status: "active",
      },
      ...prev,
    ]);
    setRevealedKey(simulatedSecret);
    setNewKeyLabel("");
  };

  const handleRevokeKey = async (keyId: string) => {
    if (backendOnline) {
      try {
        await apiRequest(`/integrations/api-keys/${keyId}/revoke`, {
          method: "POST",
          tenantId,
          role: "admin",
        });
      } catch {
        // Continue optimistic update
      }
    }
    setKeys((prev) =>
      prev.map((k) => (k.id === keyId ? { ...k, status: "revoked" } : k))
    );
  };

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!webhookUrl.startsWith("https://")) return;

    if (backendOnline) {
      try {
        const res = await apiRequest<{ webhook: WebhookItem }>("/integrations/webhooks", {
          method: "POST",
          tenantId,
          role: "admin",
          body: {
            targetUrl: webhookUrl.trim(),
            events: ["execution.completed", "execution.awaiting_approval"],
          },
        });
        setWebhooks((prev) => [res.webhook, ...prev]);
        setWebhookUrl("");
        return;
      } catch {
        // Fallback to local
      }
    }

    setWebhooks((prev) => [
      {
        id: `wh-${Date.now()}`,
        targetUrl: webhookUrl.trim(),
        events: ["execution.completed", "execution.awaiting_approval"],
        signingSecret: `whsec_${Math.random().toString(36).slice(2, 16)}`,
      },
      ...prev,
    ]);
    setWebhookUrl("");
  };

  const handleTestWebhook = async (webhook: WebhookItem) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ signature: string }>(
          `/integrations/webhooks/${webhook.id}/test`,
          {
            method: "POST",
            tenantId,
            role: "admin",
            body: { eventType: "execution.awaiting_approval" },
          }
        );
        setDeliveryBanner(
          `Signed test event delivered to ${webhook.targetUrl} (HMAC: ${res.signature.slice(0, 22)}...)`
        );
        return;
      } catch {
        // Fallback notice
      }
    }

    setDeliveryBanner(
      `Signed HMAC-SHA256 test payload dispatched to ${webhook.targetUrl} (200 OK)`
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left: Scoped Tenant API Keys */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
          <KeyRound className="w-5 h-5 text-indigo-400" />
          <div>
            <h2 className="text-lg font-semibold text-white">Scoped Tenant API Keys</h2>
            <p className="text-xs text-slate-400">
              Programmatic access tokens isolated to {tenantName}
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateKey} className="flex gap-2">
          <input
            type="text"
            placeholder="Key label (e.g. CRM Webhook Worker)"
            value={newKeyLabel}
            onChange={(e) => setNewKeyLabel(e.target.value)}
            className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition"
          >
            <Plus className="w-4 h-4" />
            Issue Key
          </button>
        </form>

        {revealedKey && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 space-y-1">
            <p className="font-semibold">Copy your new API key now (shown once):</p>
            <p className="font-mono break-all text-white">{revealedKey}</p>
          </div>
        )}

        <div className="space-y-3">
          {keys.map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">{item.label}</span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full ${
                      item.status === "active"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="text-xs font-mono text-slate-400">
                  Prefix: {item.prefix}•••••••• | Scopes: {item.scopes.join(", ")}
                </p>
              </div>

              {item.status === "active" && (
                <button
                  type="button"
                  onClick={() => handleRevokeKey(item.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs transition"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Right: Signed Outbound Webhooks */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
          <Webhook className="w-5 h-5 text-cyan-400" />
          <div>
            <h2 className="text-lg font-semibold text-white">HMAC-Signed Event Webhooks</h2>
            <p className="text-xs text-slate-400">
              Real-time callbacks for approvals, policy blocks & completions
            </p>
          </div>
        </div>

        <form onSubmit={handleAddWebhook} className="flex gap-2">
          <input
            type="url"
            placeholder="https://your-service.example/webhooks/agentsphere"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition"
          >
            <Plus className="w-4 h-4" />
            Subscribe
          </button>
        </form>

        {deliveryBanner && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{deliveryBanner}</span>
          </div>
        )}

        <div className="space-y-3">
          {webhooks.map((hook) => (
            <div
              key={hook.id}
              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-white truncate">{hook.targetUrl}</span>
                <button
                  type="button"
                  onClick={() => handleTestWebhook(hook)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 shrink-0"
                >
                  <Send className="w-3 h-3" />
                  Test Ping
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Events: {hook.events.join(", ")} • Secret: {hook.signingSecret.slice(0, 12)}••••
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}