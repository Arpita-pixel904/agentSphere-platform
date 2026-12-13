export interface Tenant {
  id: string;
  name: string;
  plan: "Starter" | "Growth" | "Enterprise";
  monthlyTokenQuota: number;
  usedTokens: number;
}

export interface AgentConfig {
  id: string;
  tenantId: string;
  name: string;
  role: string;
  model: "gpt-4o" | "claude-3-7-sonnet" | "gemini-2.0-flash";
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
  promptVersion: string;
  enabledTools: string[];
  approvalRequired: boolean;
}

export interface WorkflowStep {
  id: string;
  order: number;
  type: "prompt" | "retrieval" | "tool_call" | "human_approval";
  title: string;
  configSummary: string;
  timeoutSec: number;
}

export interface KnowledgeDocument {
  id: string;
  tenantId: string;
  fileName: string;
  fileType: "PDF" | "Markdown" | "CSV" | "TXT";
  sizeKb: number;
  chunksCount: number;
  status: "Indexed" | "Processing" | "Failed";
  uploadedAt: string;
}

export interface ExecutionTrace {
  id: string;
  tenantId: string;
  agentName: string;
  status: "Completed" | "Awaiting Approval" | "Blocked (Policy)";
  tokensUsed: number;
  latencyMs: number;
  timestamp: string;
  steps: {
    stepName: string;
    detail: string;
    durationMs: number;
    status: "ok" | "warning" | "blocked";
  }[];
}