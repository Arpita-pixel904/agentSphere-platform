"use client";

import React from "react";
import { ExecutionTrace, Tenant } from "@/types/agentsphere";
import { Activity, CheckCircle2, ShieldAlert, Clock } from "lucide-react";

interface UsageAndTracesProps {
  tenant: Tenant;
  traces: ExecutionTrace[];
  onApproveTrace: (traceId: string) => void;
}

export default function UsageAndTraces({
  tenant,
  traces,
  onApproveTrace,
}: UsageAndTracesProps) {
  const usagePct = Math.min(
    100,
    Math.round((tenant.usedTokens / tenant.monthlyTokenQuota) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Monthly Token Quota ({tenant.plan})</p>
          <p className="text-2xl font-bold text-white mt-1">
            {tenant.usedTokens.toLocaleString("en-IN")}{" "}
            <span className="text-xs font-normal text-slate-400">
              / {tenant.monthlyTokenQuota.toLocaleString("en-IN")}
            </span>
          </p>
          <div className="w-full bg-slate-800 h-2 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-indigo-500 h-full rounded-full"
              style={{ width: `${usagePct}%` }}
            />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Recorded Tenant Executions</p>
          <p className="text-2xl font-bold text-white mt-1">{traces.length}</p>
          <p className="text-xs text-emerald-400 mt-2">100% Tenant-Scoped Audit Trail</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Pending Human Approvals</p>
          <p className="text-2xl font-bold text-amber-400 mt-1">
            {traces.filter((t) => t.status === "Awaiting Approval").length}
          </p>
          <p className="text-xs text-slate-400 mt-2">High-risk tool calls gated</p>
        </div>
      </div>

      {/* Execution Traces */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-4">
          <Activity className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-semibold text-white">Live Execution Traces & Audit Log</h2>
        </div>

        <div className="space-y-4">
          {traces.map((trace) => (
            <div
              key={trace.id}
              className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs px-2.5 py-1 rounded bg-slate-900 text-indigo-300 border border-slate-800">
                    {trace.id}
                  </span>
                  <span className="text-sm font-semibold text-white">{trace.agentName}</span>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                      trace.status === "Completed"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : trace.status === "Awaiting Approval"
                        ? "bg-amber-500/15 text-amber-300"
                        : "bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {trace.status}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-400">
                  <span>{trace.tokensUsed} tokens</span>
                  <span>{trace.latencyMs} ms</span>
                  <span>{trace.timestamp}</span>
                  {trace.status === "Awaiting Approval" && (
                    <button
                      type="button"
                      onClick={() => onApproveTrace(trace.id)}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition"
                    >
                      Approve & Resume
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5 pl-2 border-l-2 border-slate-800">
                {trace.steps.map((s, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs py-1">
                    <div className="flex items-center gap-2">
                      {s.status === "ok" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                      {s.status === "warning" && <Clock className="w-3.5 h-3.5 text-amber-400" />}
                      {s.status === "blocked" && <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />}
                      <span className="font-medium text-slate-200">{s.stepName}:</span>
                      <span className="text-slate-400">{s.detail}</span>
                    </div>
                    <span className="font-mono text-slate-500">{s.durationMs}ms</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}