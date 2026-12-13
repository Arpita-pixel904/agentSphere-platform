"use client";

import React, { useState, useEffect } from "react";
import { AgentConfig } from "@/types/agentsphere";
import { AVAILABLE_TOOLS } from "@/lib/mockData";
import { agentConfigSchema } from "@/lib/validation";
import { Bot, ShieldCheck, Wrench, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";

interface AgentBuilderProps {
  agent: AgentConfig;
  onSaveAgent: (updated: AgentConfig) => void;
}

export default function AgentBuilder({ agent, onSaveAgent }: AgentBuilderProps) {
  const [name, setName] = useState(agent.name);
  const [role, setRole] = useState(agent.role);
  const [model, setModel] = useState<AgentConfig["model"]>(agent.model);
  const [temperature, setTemperature] = useState(agent.temperature);
  const [maxTokens, setMaxTokens] = useState(agent.maxTokens);
  const [systemPrompt, setSystemPrompt] = useState(agent.systemPrompt);
  const [enabledTools, setEnabledTools] = useState<string[]>(agent.enabledTools);
  const [approvalRequired, setApprovalRequired] = useState(agent.approvalRequired);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setName(agent.name);
    setRole(agent.role);
    setModel(agent.model);
    setTemperature(agent.temperature);
    setMaxTokens(agent.maxTokens);
    setSystemPrompt(agent.systemPrompt);
    setEnabledTools(agent.enabledTools);
    setApprovalRequired(agent.approvalRequired);
    setError(null);
    setSavedNotice(null);
  }, [agent]);

  const toggleTool = (toolId: string) => {
    setEnabledTools((prev) =>
      prev.includes(toolId) ? prev.filter((t) => t !== toolId) : [...prev, toolId]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);

    const parsed = agentConfigSchema.safeParse({
      name: name.trim(),
      role: role.trim(),
      model,
      temperature: Number(temperature),
      maxTokens: Number(maxTokens),
      systemPrompt: systemPrompt.trim(),
      enabledTools,
      approvalRequired,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid agent configuration");
      return;
    }

    const nextPatch = Number(agent.promptVersion.split(".")[2] || 0) + 1;
    const majorMinor = agent.promptVersion.split(".").slice(0, 2).join(".");
    const updatedAgent: AgentConfig = {
      ...agent,
      ...parsed.data,
      promptVersion: `${majorMinor}.${nextPatch}`,
    };

    onSaveAgent(updatedAgent);
    setSavedNotice(`Saved configuration & bumped prompt version to ${updatedAgent.promptVersion}`);
  };

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Bot className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-semibold text-white">Agent & Prompt Editor</h2>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
            Prompt {agent.promptVersion}
          </span>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {savedNotice && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Agent Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Primary Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as AgentConfig["model"])}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="claude-3-7-sonnet">claude-3-7-sonnet (Reasoning)</option>
              <option value="gpt-4o">gpt-4o (General & Tool Use)</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash (Low Latency)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Agent Role & Scope</label>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Temperature ({temperature})
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className="w-full accent-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Max Output Tokens</label>
            <input
              type="number"
              min={256}
              max={32000}
              value={maxTokens}
              onChange={(e) => setMaxTokens(Number(e.target.value))}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-400">System Prompt & Tenant Guardrails</label>
            <span className="text-xs text-slate-500">{systemPrompt.length} / 4000 chars</span>
          </div>
          <textarea
            rows={5}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 p-3.5 text-sm font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={approvalRequired}
              onChange={(e) => setApprovalRequired(e.target.checked)}
              className="rounded border-slate-700 bg-slate-950 text-indigo-500 focus:ring-indigo-500"
            />
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            Enforce human-in-the-loop approval for external write tools
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition"
          >
            <Sparkles className="w-4 h-4" />
            Save Agent Version
          </button>
        </div>
      </div>

      {/* Tool Registry Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-4">
          <Wrench className="w-5 h-5 text-emerald-400" />
          <h3 className="text-base font-semibold text-white">Scoped Tool Registry</h3>
        </div>
        <p className="text-xs text-slate-400">
          Only selected tools are injected into this tenant agent&apos;s execution sandbox.
        </p>

        <div className="space-y-3">
          {AVAILABLE_TOOLS.map((tool) => {
            const active = enabledTools.includes(tool.id);
            return (
              <div
                key={tool.id}
                onClick={() => toggleTool(tool.id)}
                className={`p-3 rounded-lg border cursor-pointer transition ${
                  active
                    ? "bg-indigo-500/10 border-indigo-500/50 text-white"
                    : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{tool.name}</span>
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => {}}
                    className="accent-indigo-500"
                  />
                </div>
                <div className="flex items-center justify-between mt-1.5 text-xs">
                  <span className="font-mono text-slate-500">{tool.id}</span>
                  <span
                    className={`px-2 py-0.5 rounded ${
                      tool.risk.startsWith("High")
                        ? "bg-amber-500/15 text-amber-300"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Risk: {tool.risk}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </form>
  );
}