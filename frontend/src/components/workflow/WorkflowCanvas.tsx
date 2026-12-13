"use client";

import React, { useState } from "react";
import { WorkflowStep } from "@/types/agentsphere";
import { workflowStepSchema } from "@/lib/validation";
import { GitBranch, Plus, ArrowDown, Clock, Trash2, AlertCircle } from "lucide-react";

interface WorkflowCanvasProps {
  steps: WorkflowStep[];
  onAddStep: (step: Omit<WorkflowStep, "id" | "order">) => void;
  onRemoveStep: (id: string) => void;
}

const STEP_BADGES: Record<WorkflowStep["type"], string> = {
  retrieval: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  prompt: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  tool_call: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  human_approval: "bg-amber-500/15 text-amber-300 border-amber-500/30",
};

export default function WorkflowCanvas({
  steps,
  onAddStep,
  onRemoveStep,
}: WorkflowCanvasProps) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<WorkflowStep["type"]>("tool_call");
  const [configSummary, setConfigSummary] = useState("");
  const [timeoutSec, setTimeoutSec] = useState(30);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = workflowStepSchema.safeParse({
      title: title.trim(),
      type,
      configSummary: configSummary.trim(),
      timeoutSec: Number(timeoutSec),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid step input");
      return;
    }

    onAddStep(parsed.data);
    setTitle("");
    setConfigSummary("");
    setTimeoutSec(30);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Structured Workflow Pipeline */}
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
          <div className="flex items-center gap-2.5">
            <GitBranch className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-semibold text-white">Structured Workflow Canvas</h2>
          </div>
          <span className="text-xs text-slate-400">{steps.length} Bounded Execution Steps</span>
        </div>

        <div className="space-y-3">
          {steps.map((step, index) => (
            <React.Fragment key={step.id}>
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-slate-800 text-xs font-bold text-white flex items-center justify-center">
                        {index + 1}
                      </span>
                      <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                      <span
                        className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                          STEP_BADGES[step.type]
                        }`}
                      >
                        {step.type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 pl-8">{step.configSummary}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400 bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      {step.timeoutSec}s
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveStep(step.id)}
                      aria-label={`Remove ${step.title}`}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {index < steps.length - 1 && (
                <div className="flex justify-center">
                  <ArrowDown className="w-4 h-4 text-slate-600" />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Add Step Form */}
      <form
        onSubmit={handleCreate}
        className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4 h-fit"
      >
        <h3 className="text-base font-semibold text-white border-b border-slate-800 pb-3">
          Append Workflow Node
        </h3>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Step Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as WorkflowStep["type"])}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
          >
            <option value="retrieval">Knowledge Retrieval</option>
            <option value="prompt">LLM Reasoning Prompt</option>
            <option value="tool_call">External Tool Call</option>
            <option value="human_approval">Human Approval Gate</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Step Title</label>
          <input
            type="text"
            placeholder="e.g. Verify Invoice Duplication"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            Execution & Retry Policy
          </label>
          <input
            type="text"
            placeholder="e.g. Idempotent check, max retries=2"
            value={configSummary}
            onChange={(e) => setConfigSummary(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            Timeout Guardrail (seconds)
          </label>
          <input
            type="number"
            min={5}
            max={300}
            value={timeoutSec}
            onChange={(e) => setTimeoutSec(Number(e.target.value))}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition"
        >
          <Plus className="w-4 h-4" />
          Add Step to Pipeline
        </button>
      </form>
    </div>
  );
}