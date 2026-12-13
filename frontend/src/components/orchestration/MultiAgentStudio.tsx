"use client";

import React, { useState } from "react";
import { apiRequest } from "@/lib/api/client";
import { Network, Play, ArrowRight, CheckCircle2, ShieldAlert } from "lucide-react";

interface MultiAgentStudioProps {
  tenantId: string;
  tenantName: string;
  backendOnline: boolean;
}

interface HandoffStep {
  hop: number;
  fromAgent: string;
  toAgent: string;
  action: string;
  durationMs: number;
  status: "ok" | "blocked";
}

interface DelegationResult {
  id: string;
  status: string;
  hopsExecuted: number;
  maxHops: number;
  finalSynthesis: string;
  handoffs: HandoffStep[];
}

export default function MultiAgentStudio({
  tenantId,
  tenantName,
  backendOnline,
}: MultiAgentStudioProps) {
  const [objective, setObjective] = useState(
    "Verify refund policy compliance and draft customer resolution summary"
  );
  const [maxHops, setMaxHops] = useState(3);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<DelegationResult | null>(null);

  const handleDelegate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (objective.trim().length < 5) return;
    setRunning(true);

    try {
      if (backendOnline) {
        const res = await apiRequest<{ delegation: DelegationResult }>(
          "/orchestrate/delegate",
          {
            method: "POST",
            tenantId,
            role: "operator",
            body: { objective: objective.trim(), maxHops },
          }
        );
        setResult(res.delegation);
        setRunning(false);
        return;
      }

      // Standalone sandbox fallback
     // Standalone sandbox fallback
      const allSimulatedHandoffs: HandoffStep[] = [
        {
          hop: 1,
          fromAgent: "Supervisor Planner Agent",
          toAgent: "Tenant Knowledge Researcher",
          action: `Scoped retrieval across ${tenantName} knowledge namespace`,
          durationMs: 140,
          status: "ok",
        },
        {
          hop: 2,
          fromAgent: "Tenant Knowledge Researcher",
          toAgent: "Policy & Risk Guardrail Reviewer",
          action: "Verified grounded citations & PII sanitization rules",
          durationMs: 185,
          status: "ok",
        },
        {
          hop: 3,
          fromAgent: "Policy & Risk Guardrail Reviewer",
          toAgent: "Action & Webhook Coordinator",
          action: "Validated human approval thresholds & prepared summary",
          durationMs: 155,
          status: "ok",
        },
      ];

      const simulatedHandoffs = allSimulatedHandoffs.slice(0, maxHops);

      setResult({
        id: `orch-${Date.now()}`,
        status: "Completed",
        hopsExecuted: simulatedHandoffs.length,
        maxHops,
        finalSynthesis: `[${tenantName} Multi-Agent Consensus] Completed "${objective.trim()}" across ${simulatedHandoffs.length} bounded delegation hop(s).`,
        handoffs: simulatedHandoffs,
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form
        onSubmit={handleDelegate}
        className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5 h-fit"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
          <Network className="w-5 h-5 text-indigo-400" />
          <div>
            <h2 className="text-lg font-semibold text-white">Supervisor Router</h2>
            <p className="text-xs text-slate-400">Bounded multi-agent delegation ({tenantName})</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Multi-Agent Task Objective
          </label>
          <textarea
            rows={3}
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 p-3 text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Max Delegation Hop Budget ({maxHops} / 4 max)
          </label>
          <input
            type="range"
            min={1}
            max={4}
            value={maxHops}
            onChange={(e) => setMaxHops(Number(e.target.value))}
            className="w-full accent-indigo-500"
          />
        </div>

        <button
          type="submit"
          disabled={running}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition"
        >
          <Play className="w-4 h-4" />
          {running ? "Delegating Across Agents..." : "Run Supervisor Delegation"}
        </button>
      </form>

      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="border-b border-slate-800 pb-4">
          <h2 className="text-lg font-semibold text-white">
            Bounded Agent Handoff Graph & Consensus
          </h2>
          <p className="text-xs text-slate-400">
            Enforces strict hop ceilings to prevent infinite agent-to-agent loops
          </p>
        </div>

        {!result ? (
          <div className="p-8 rounded-xl bg-slate-950 border border-dashed border-slate-800 text-center text-xs text-slate-500">
            Submit an objective on the left to trace supervisor-to-specialist agent handoffs.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-indigo-300">{result.id}</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                  {result.status} ({result.hopsExecuted}/{result.maxHops} hops)
                </span>
              </div>
              <p className="text-sm text-white pt-1">{result.finalSynthesis}</p>
            </div>

            <div className="space-y-2.5">
              {result.handoffs.map((h) => (
                <div
                  key={h.hop}
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white">
                      {h.status === "ok" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-rose-400" />
                      )}
                      <span>Hop {h.hop}:</span>
                      <span className="text-indigo-300">{h.fromAgent}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                      <span className="text-cyan-300">{h.toAgent}</span>
                    </div>
                    <p className="text-xs text-slate-400 pl-6">{h.action}</p>
                  </div>
                  <span className="text-xs font-mono text-slate-500">{h.durationMs}ms</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}