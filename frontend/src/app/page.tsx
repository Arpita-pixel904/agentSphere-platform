"use client";

import React, { useState } from "react";
import {
  INITIAL_AGENTS,
  INITIAL_KNOWLEDGE,
  INITIAL_TENANTS,
  INITIAL_TRACES,
  INITIAL_WORKFLOW_STEPS,
} from "@/lib/mockData";
import {
  AgentConfig,
  ExecutionTrace,
  KnowledgeDocument,
  WorkflowStep,
} from "@/types/agentsphere";
import AgentBuilder from "@/components/agent/AgentBuilder";
import WorkflowCanvas from "@/components/workflow/WorkflowCanvas";
import KnowledgeManager from "@/components/knowledge/KnowledgeManager";
import UsageAndTraces from "@/components/dashboard/UsageAndTraces";
import { Layers, Building2, Bot, GitBranch, Database, Activity } from "lucide-react";

type TabKey = "builder" | "workflow" | "knowledge" | "traces";

export default function AgentSphereDashboard() {
  const [selectedTenantId, setSelectedTenantId] = useState<string>(INITIAL_TENANTS[0].id);
  const [activeTab, setActiveTab] = useState<TabKey>("builder");
  const [agents, setAgents] = useState<AgentConfig[]>(INITIAL_AGENTS);
  const [workflows, setWorkflows] =
    useState<Record<string, WorkflowStep[]>>(INITIAL_WORKFLOW_STEPS);
  const [knowledgeDocs, setKnowledgeDocs] =
    useState<KnowledgeDocument[]>(INITIAL_KNOWLEDGE);
  const [traces, setTraces] = useState<ExecutionTrace[]>(INITIAL_TRACES);

  const activeTenant =
    INITIAL_TENANTS.find((t) => t.id === selectedTenantId) || INITIAL_TENANTS[0];

  const activeAgent =
    agents.find((a) => a.tenantId === selectedTenantId) || agents[0];

  const tenantSteps = workflows[selectedTenantId] || [];
  const tenantDocs = knowledgeDocs.filter((d) => d.tenantId === selectedTenantId);
  const tenantTraces = traces.filter((t) => t.tenantId === selectedTenantId);

  const handleSaveAgent = (updated: AgentConfig) => {
    setAgents((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  };

  const handleAddWorkflowStep = (stepInput: Omit<WorkflowStep, "id" | "order">) => {
    const newStep: WorkflowStep = {
      ...stepInput,
      id: `step-${Date.now()}`,
      order: tenantSteps.length + 1,
    };
    setWorkflows((prev) => ({
      ...prev,
      [selectedTenantId]: [...(prev[selectedTenantId] || []), newStep],
    }));
  };

  const handleRemoveWorkflowStep = (id: string) => {
    setWorkflows((prev) => ({
      ...prev,
      [selectedTenantId]: (prev[selectedTenantId] || []).filter((s) => s.id !== id),
    }));
  };

  const handleUploadDocument = (fileName: string, sizeKb: number) => {
    const ext = fileName.split(".").pop()?.toUpperCase() || "TXT";
    const fileType =
      ext === "PDF" || ext === "CSV" || ext === "TXT" ? ext : "Markdown";

    const newDoc: KnowledgeDocument = {
      id: `doc-${Date.now()}`,
      tenantId: selectedTenantId,
      fileName,
      fileType,
      sizeKb,
      chunksCount: Math.max(4, Math.ceil(sizeKb / 28)),
      status: "Indexed",
      uploadedAt: "2026-12-13 22:35 IST",
    };
    setKnowledgeDocs((prev) => [newDoc, ...prev]);
  };

  const handleApproveTrace = (traceId: string) => {
    setTraces((prev) =>
      prev.map((t) =>
        t.id === traceId
          ? {
              ...t,
              status: "Completed",
              steps: [
                ...t.steps,
                {
                  stepName: "4. Approved & Executed Tool",
                  detail: "Operator sign-off verified; webhook completed with HTTP 200",
                  durationMs: 310,
                  status: "ok",
                },
              ],
            }
          : t
      )
    );
  };

  const navItems: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: "builder", label: "Agent & Prompt Builder", icon: <Bot className="w-4 h-4" /> },
    { key: "workflow", label: "Workflow Canvas", icon: <GitBranch className="w-4 h-4" /> },
    { key: "knowledge", label: "Knowledge Base", icon: <Database className="w-4 h-4" /> },
    { key: "traces", label: "Usage & Execution Traces", icon: <Activity className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">AgentSphere</h1>
              <p className="text-xs text-slate-400">Multi-Tenant AI Agent & Workflow Studio</p>
            </div>
          </div>

          {/* Tenant Isolation Switcher */}
          <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2">
            <Building2 className="w-4 h-4 text-indigo-400" />
            <label htmlFor="tenant-select" className="text-xs text-slate-400">
              Active Tenant:
            </label>
            <select
              id="tenant-select"
              value={selectedTenantId}
              onChange={(e) => setSelectedTenantId(e.target.value)}
              className="bg-transparent text-sm font-medium text-white focus:outline-none"
            >
              {INITIAL_TENANTS.map((tenant) => (
                <option key={tenant.id} value={tenant.id} className="bg-slate-900">
                  {tenant.name} ({tenant.plan})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-2 overflow-x-auto pb-3">
          {navItems.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap ${
                activeTab === tab.key
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/60"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === "builder" && (
          <AgentBuilder agent={activeAgent} onSaveAgent={handleSaveAgent} />
        )}
        {activeTab === "workflow" && (
          <WorkflowCanvas
            steps={tenantSteps}
            onAddStep={handleAddWorkflowStep}
            onRemoveStep={handleRemoveWorkflowStep}
          />
        )}
        {activeTab === "knowledge" && (
          <KnowledgeManager
            tenantName={activeTenant.name}
            documents={tenantDocs}
            onUploadDocument={handleUploadDocument}
          />
        )}
        {activeTab === "traces" && (
          <UsageAndTraces
            tenant={activeTenant}
            traces={tenantTraces}
            onApproveTrace={handleApproveTrace}
          />
        )}
      </main>
    </div>
  );
}