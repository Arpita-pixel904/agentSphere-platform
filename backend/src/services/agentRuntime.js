import { store } from "../store/memoryStore.js";
import { inspectPromptSecurity, redactPII } from "./guardrails.js";
import { retrieveTenantCitations } from "./ragEngine.js";

const HIGH_RISK_TOOLS = ["refund_trigger"];

export function executeAgentRun({ tenant, agent, inputPrompt, requestedTool }) {
  const start = Date.now();
  const sanitizedPrompt = redactPII(inputPrompt);

  // 1. Prompt Injection & Tenant Boundary Guardrail
  const securityCheck = inspectPromptSecurity(inputPrompt);
  if (!securityCheck.safe) {
    const blockedTrace = {
      id: `exec-${Date.now()}`,
      tenantId: tenant.id,
      agentId: agent.id,
      agentName: agent.name,
      inputPrompt: sanitizedPrompt,
      status: "Blocked (Policy)",
      tokensUsed: 180,
      latencyMs: Date.now() - start + 35,
      output: `Execution blocked by guardrail ${securityCheck.ruleId}: ${securityCheck.reason}.`,
      createdAt: new Date().toISOString(),
      steps: [
        {
          stepName: `1. Input Policy Guardrail (${securityCheck.ruleId})`,
          detail: securityCheck.reason,
          durationMs: 35,
          status: "blocked",
        },
      ],
    };
    tenant.usedTokens += blockedTrace.tokensUsed;
    store.executions.unshift(blockedTrace);
    return blockedTrace;
  }

  // 2. Grounded Tenant-Scoped RAG Retrieval
  const citations = retrieveTenantCitations({
    tenantId: tenant.id,
    query: sanitizedPrompt,
    topK: 3,
  });
  const topCitation = citations[0];

  // 3. Tool Governance & Human Approval Check
  const toolToUse = requestedTool || agent.enabledTools[0] || "kb_retriever";
  if (!agent.enabledTools.includes(toolToUse)) {
    const deniedTrace = {
      id: `exec-${Date.now()}`,
      tenantId: tenant.id,
      agentId: agent.id,
      agentName: agent.name,
      inputPrompt: sanitizedPrompt,
      status: "Blocked (Policy)",
      tokensUsed: 220,
      latencyMs: Date.now() - start + 48,
      output: `Tool '${toolToUse}' is not enabled in agent's scoped tool registry.`,
      createdAt: new Date().toISOString(),
      steps: [
        {
          stepName: "1. Scoped Tool Registry Check",
          detail: `Denied unauthorized tool invocation: ${toolToUse}`,
          durationMs: 48,
          status: "blocked",
        },
      ],
    };
    tenant.usedTokens += deniedTrace.tokensUsed;
    store.executions.unshift(deniedTrace);
    return deniedTrace;
  }

  const requiresApproval =
    agent.approvalRequired && HIGH_RISK_TOOLS.includes(toolToUse);

  const tokensUsed = Math.min(
    agent.maxTokens,
    450 + Math.ceil(sanitizedPrompt.length * 2.5)
  );

  if (tenant.usedTokens + tokensUsed > tenant.monthlyTokenQuota) {
    const err = new Error("Tenant monthly token quota exceeded.");
    err.statusCode = 429;
    throw err;
  }

  tenant.usedTokens += tokensUsed;

  const steps = [
    {
      stepName: "1. Grounded RAG Retrieval",
      detail: topCitation
        ? `Matched ${citations.length} citation(s); top source ${topCitation.fileName} (score=${topCitation.score})`
        : "No matching tenant chunks; answered using system policy",
      durationMs: 185,
      status: "ok",
    },
    {
      stepName: `2. LLM Synthesis (${agent.model})`,
      detail: `Generated structured response at temperature=${agent.temperature}`,
      durationMs: 640,
      status: "ok",
    },
  ];

  if (requiresApproval) {
    steps.push({
      stepName: "3. Human Approval Gate",
      detail: `Paused: High-risk tool '${toolToUse}' requires operator approval`,
      durationMs: 25,
      status: "warning",
    });
  } else {
    steps.push({
      stepName: `3. Tool Execution (${toolToUse})`,
      detail: `Executed '${toolToUse}' within tenant sandbox`,
      durationMs: 210,
      status: "ok",
    });
  }

  const trace = {
    id: `exec-${Date.now()}`,
    tenantId: tenant.id,
    agentId: agent.id,
    agentName: agent.name,
    inputPrompt: sanitizedPrompt,
    status: requiresApproval ? "Awaiting Approval" : "Completed",
    tokensUsed,
    latencyMs: steps.reduce((sum, s) => sum + s.durationMs, 0),
    citations,
    output: requiresApproval
      ? `Prepared action for '${toolToUse}'. Awaiting operator sign-off before commit.`
      : `[${agent.name}] Grounded answer (${
          topCitation ? `Source: ${topCitation.fileName}` : "System Policy"
        }): "${sanitizedPrompt}"`,
    createdAt: new Date().toISOString(),
    steps,
  };

  store.executions.unshift(trace);
  return trace;
}