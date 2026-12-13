"use client";

import React, { useState, useEffect } from "react";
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
  Tenant,
  WorkflowStep,
} from "@/types/agentsphere";
import { apiRequest, checkBackendHealth } from "@/lib/api/client";
import AgentBuilder from "@/components/agent/AgentBuilder";
import WorkflowCanvas from "@/components/workflow/WorkflowCanvas";
import KnowledgeManager from "@/components/knowledge/KnowledgeManager";
import UsageAndTraces from "@/components/dashboard/UsageAndTraces";
import PlaygroundAndEval from "@/components/playground/PlaygroundAndEval";
import BillingAndQuotas from "@/components/billing/BillingAndQuotas";
import DeveloperIntegrations from "@/components/integrations/DeveloperIntegrations";
import DisasterRecoveryConsole from "@/components/dr/DisasterRecoveryConsole";
import ComplianceAuditConsole from "@/components/compliance/ComplianceAuditConsole";
import MultiAgentStudio from "@/components/orchestration/MultiAgentStudio";
import {
  Layers,
  Building2,
  Bot,
  GitBranch,
  Database,
  Activity,
  Sparkles,
  CreditCard,
  KeyRound,
  ShieldAlert,
  FileCheck2,
  Network,
  Wifi,
  WifiOff,
} from "lucide-react";

type TabKey =
  | "builder"
  | "workflow"
  | "knowledge"
  | "playground"
  | "orchestration"
  | "traces"
  | "billing"
  | "integrations"
  | "dr"
  | "compliance";

export default function AgentSphereDashboard() {
  const [tenants, setTenants] = useState<Tenant[]>(INITIAL_TENANTS);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(INITIAL_TENANTS[0].id);
  const [activeTab, setActiveTab] = useState<TabKey>("builder");
  const [backendOnline, setBackendOnline] = useState<boolean>(false);

  const [agents, setAgents] = useState<AgentConfig[]>(INITIAL_AGENTS);
  const [workflows, setWorkflows] =
    useState<Record<string, WorkflowStep[]>>(INITIAL_WORKFLOW_STEPS);
  const [knowledgeDocs, setKnowledgeDocs] =
    useState<KnowledgeDocument[]>(INITIAL_KNOWLEDGE);
  const [traces, setTraces] = useState<ExecutionTrace[]>(INITIAL_TRACES);

  useEffect(() => {
    let mounted = true;
    checkBackendHealth().then((ok) => {
      if (mounted) setBackendOnline(ok);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!backendOnline) return;

    async function syncTenantData() {
      try {
        const [agentsRes, docsRes, execRes] = await Promise.all([
          apiRequest<{ agents: AgentConfig[] }>("/agents", { tenantId: selectedTenantId }),
          apiRequest<{ documents: KnowledgeDocument[] }>("/knowledge", {
            tenantId: selectedTenantId,
          }),
          apiRequest<{ executions: ExecutionTrace[] }>("/executions", {
            tenantId: selectedTenantId,
          }),
        ]);

        if (agentsRes.agents?.length) {
          setAgents((prev) => [
            ...prev.filter((a) => a.tenantId !== selectedTenantId),
            ...agentsRes.agents,
          ]);
        }
        if (docsRes.documents) {
          setKnowledgeDocs((prev) => [
            ...prev.filter((d) => d.tenantId !== selectedTenantId),
            ...docsRes.documents,
          ]);
        }
        if (execRes.executions) {
          setTraces((prev) => [
            ...prev.filter((t) => t.tenantId !== selectedTenantId),
            ...execRes.executions,
          ]);
        }
      } catch {
        // Keep local resilient state if transient network error occurs
      }
    }

    syncTenantData();
  }, [backendOnline, selectedTenantId]);

  const activeTenant =
    tenants.find((t) => t.id === selectedTenantId) || tenants[0];

  const activeAgent =
    agents.find((a) => a.tenantId === selectedTenantId) || agents[0];

  const tenantSteps = workflows[selectedTenantId] || [];
  const tenantDocs = knowledgeDocs.filter((d) => d.tenantId === selectedTenantId);
  const tenantTraces = traces.filter((t) => t.tenantId === selectedTenantId);

  const handleSaveAgent = async (updated: AgentConfig) => {
    setAgents((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));

    if (backendOnline) {
      try {
        const res = await apiRequest<{ agent: AgentConfig }>(`/agents/${updated.id}`, {
          method: "PATCH",
          tenantId: selectedTenantId,
          role: "admin",
          body: {
            name: updated.name,
            role: updated.role,
            model: updated.model,
            temperature: updated.temperature,
            maxTokens: updated.maxTokens,
            systemPrompt: updated.systemPrompt,
            enabledTools: updated.enabledTools,
            approvalRequired: updated.approvalRequired,
          },
        });
        if (res.agent) {
          setAgents((prev) => prev.map((a) => (a.id === res.agent.id ? res.agent : a)));
        }
      } catch {
        // Local optimistic update preserved
      }
    }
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

  const handleUploadDocument = async (fileName: string, sizeKb: number) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ document: KnowledgeDocument }>("/knowledge", {
          method: "POST",
          tenantId: selectedTenantId,
          role: "admin",
          body: { fileName, sizeKb },
        });
        if (res.document) {
          setKnowledgeDocs((prev) => [res.document, ...prev]);
          return;
        }
      } catch {
        // Fallback to local state
      }
    }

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
      uploadedAt: new Date().toISOString(),
    };
    setKnowledgeDocs((prev) => [newDoc, ...prev]);
  };

  const handleApproveTrace = async (traceId: string) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ execution: ExecutionTrace }>(
          `/executions/${traceId}/approve`,
          {
            method: "POST",
            tenantId: selectedTenantId,
            role: "admin",
          }
        );
        if (res.execution) {
          setTraces((prev) =>
            prev.map((t) => (t.id === traceId ? res.execution : t))
          );
          return;
        }
      } catch {
        // Fallback to local state
      }
    }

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

  const handleNewExecutionTrace = (trace: ExecutionTrace) => {
    setTraces((prev) => [trace, ...prev]);
  };

  const handlePlanUpdated = (updatedTenant: Tenant) => {
    setTenants((prev) =>
      prev.map((t) => (t.id === updatedTenant.id ? updatedTenant : t))
    );
  };

  const navItems: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: "builder", label: "Agent & Prompt Builder", icon: <Bot className="w-4 h-4" /> },
    { key: "workflow", label: "Workflow Canvas", icon: <GitBranch className="w-4 h-4" /> },
    { key: "knowledge", label: "Knowledge Base", icon: <Database className="w-4 h-4" /> },
    { key: "playground", label: "Playground & Eval Studio", icon: <Sparkles className="w-4 h-4" /> },
    { key: "orchestration", label: "Multi-Agent Studio", icon: <Network className="w-4 h-4" /> },
    { key: "traces", label: "Usage & Execution Traces", icon: <Activity className="w-4 h-4" /> },
    { key: "billing", label: "Billing & Quotas", icon: <CreditCard className="w-4 h-4" /> },
    { key: "integrations", label: "API Keys & Webhooks", icon: <KeyRound className="w-4 h-4" /> },
    { key: "dr", label: "DR & Failover", icon: <ShieldAlert className="w-4 h-4" /> },
    { key: "compliance", label: "Compliance & Audit", icon: <FileCheck2 className="w-4 h-4" /> },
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

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border ${
                backendOnline
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-slate-950 border-slate-800 text-slate-400"
              }`}
            >
              {backendOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5" />
                  Backend API Connected
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5" />
                  Standalone Sandbox Mode
                </>
              )}
            </span>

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
                {tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id} className="bg-slate-900">
                    {tenant.name} ({tenant.plan})
                  </option>
                ))}
              </select>
            </div>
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
        {activeTab === "playground" && (
          <PlaygroundAndEval
            tenantId={selectedTenantId}
            tenantName={activeTenant.name}
            agent={activeAgent}
            backendOnline={backendOnline}
            onNewExecutionTrace={handleNewExecutionTrace}
          />
        )}
        {activeTab === "orchestration" && (
          <MultiAgentStudio
            tenantId={selectedTenantId}
            tenantName={activeTenant.name}
            backendOnline={backendOnline}
          />
        )}
        {activeTab === "traces" && (
          <UsageAndTraces
            tenant={activeTenant}
            traces={tenantTraces}
            onApproveTrace={handleApproveTrace}
          />
        )}
        {activeTab === "billing" && (
          <BillingAndQuotas
            tenant={activeTenant}
            backendOnline={backendOnline}
            onPlanUpdated={handlePlanUpdated}
          />
        )}
        {activeTab === "integrations" && (
          <DeveloperIntegrations
            tenantId={selectedTenantId}
            tenantName={activeTenant.name}
            backendOnline={backendOnline}
          />
        )}
        {activeTab === "dr" && (
          <DisasterRecoveryConsole
            tenantId={selectedTenantId}
            tenantName={activeTenant.name}
            backendOnline={backendOnline}
          />
        )}
        {activeTab === "compliance" && (
          <ComplianceAuditConsole
            tenantId={selectedTenantId}
            tenantName={activeTenant.name}
            backendOnline={backendOnline}
          />
        )}
      </main>
    </div>
  );
}